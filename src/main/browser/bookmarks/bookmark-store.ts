import { randomUUID } from 'node:crypto';

import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BookmarksListener } from '@shared/browser/bookmarks-listener';
import type { MoveBookmarkRequest } from '@shared/browser/move-bookmark-request';
import type { NewBookmarkFolderRequest } from '@shared/browser/new-bookmark-folder-request';
import type { NewBookmarkRequest } from '@shared/browser/new-bookmark-request';
import type { UpdateBookmarkRequest } from '@shared/browser/update-bookmark-request';

import { enumMemberOf } from '@shared/models/enum-member-of';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import { numberOf } from '../storage/number-of';
import { optionalTextOf } from '../storage/optional-text-of';
import { textOf } from '../storage/text-of';
import { BookmarkError } from './bookmark-error';
import type { BookmarkRow } from './bookmark-row';
import { buildBookmarkTree } from './build-bookmark-tree';
import type { ImportedBookmark } from './imported-bookmark';

/** The root's id, as the rows store it. */
const rootId: string = BookmarkFolderId.Root;

/**
 * The bookmark tree, in SQLite. Ported from Neo's `BookmarkTree`: one fixed folder, the root, holds
 * the list; everything in it can be renamed, moved and removed. Each change
 * answers with the whole tree, which is small.
 */
export class BookmarkStore {
  private rows: Array<BookmarkRow> = [];
  private readonly listeners: Set<BookmarksListener> = new Set<BookmarksListener>();
  private tree: Bookmarks = buildBookmarkTree([]);

  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
    private readonly newId: () => string = randomUUID,
    private readonly now: () => number = Date.now,
  ) {}

  /** The tree as it was after the last change. */
  public get bookmarks(): Bookmarks {
    return this.tree;
  }

  public async load(): Promise<Bookmarks> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, parent_id, kind, title, url, position FROM bookmarks WHERE profile_id = ?',
      [this.profileId],
    );
    this.rows = rows.map((row: SqliteRow): BookmarkRow => ({
      id: textOf(row, 'id'),
      parentId: optionalTextOf(row, 'parent_id'),
      kind: enumMemberOf(Object.values(BookmarkKind), textOf(row, 'kind')) ?? BookmarkKind.Bookmark,
      title: textOf(row, 'title'),
      url: optionalTextOf(row, 'url'),
      position: numberOf(row, 'position'),
    }));
    this.tree = buildBookmarkTree(this.rows);
    for (const listener of this.listeners) {
      listener(this.tree);
    }
    return this.tree;
  }

  /** Listens to every change, wherever it was made: a window, an agent, an import. */
  public onChanged(listener: BookmarksListener): void {
    this.listeners.add(listener);
  }

  public async add(request: NewBookmarkRequest): Promise<Bookmarks> {
    const parentId: string = request.parentId ?? BookmarkFolderId.Root;
    this.requireFolder(parentId);
    const title: string = request.title.trim() === '' ? request.url : request.title.trim();
    await this.insert([{ parentId, kind: BookmarkKind.Bookmark, title, url: request.url }]);
    return this.load();
  }

  public async addFolder(request: NewBookmarkFolderRequest): Promise<Bookmarks> {
    this.requireFolder(request.parentId);
    await this.insert([
      { parentId: request.parentId, kind: BookmarkKind.Folder, title: request.title.trim(), url: undefined },
    ]);
    return this.load();
  }

  public async update(request: UpdateBookmarkRequest): Promise<Bookmarks> {
    const row: BookmarkRow = this.require(request.id);
    if (row.id === rootId) {
      throw new BookmarkError('The top of the bookmarks can’t be renamed.');
    }
    const title: string = request.title.trim() === '' ? (request.url ?? row.url ?? row.title) : request.title.trim();
    await this.database.transaction([
      {
        sql: 'UPDATE bookmarks SET title = ?, url = ? WHERE profile_id = ? AND id = ?',
        parameters: [
          title,
          row.kind === BookmarkKind.Bookmark ? (request.url ?? row.url ?? null) : null,
          this.profileId,
          row.id,
        ],
      },
    ]);
    return this.load();
  }

  public async move(request: MoveBookmarkRequest): Promise<Bookmarks> {
    const row: BookmarkRow = this.require(request.id);
    this.requireFolder(request.parentId);
    if (row.id === rootId) {
      throw new BookmarkError('The top of the bookmarks can’t be moved.');
    }
    if (row.id === request.parentId || this.descendantsOf(row.id).has(request.parentId)) {
      throw new BookmarkError('A folder can’t be moved into itself.');
    }
    const siblings: Array<BookmarkRow> = this.childrenOf(request.parentId).filter(
      (candidate: BookmarkRow): boolean => candidate.id !== row.id,
    );
    siblings.splice(Math.min(request.index, siblings.length), 0, row);
    await this.database.transaction(
      siblings.map((sibling: BookmarkRow, position: number): SqliteStatement => ({
        sql: 'UPDATE bookmarks SET parent_id = ?, position = ? WHERE profile_id = ? AND id = ?',
        parameters: [request.parentId, position, this.profileId, sibling.id],
      })),
    );
    return this.load();
  }

  /** Removes a bookmark, or a folder and everything in it. */
  public async remove(id: string): Promise<Bookmarks> {
    this.require(id);
    if (id === rootId) {
      throw new BookmarkError('The top of the bookmarks can’t be removed.');
    }
    const doomed: ReadonlyArray<string> = [id, ...this.descendantsOf(id)];
    await this.database.transaction(
      doomed.map((victim: string): SqliteStatement => ({
        sql: 'DELETE FROM bookmarks WHERE profile_id = ? AND id = ?',
        parameters: [this.profileId, victim],
      })),
    );
    return this.load();
  }

  /**
   * Imports bookmarks read from a file into a new folder at the end of the list, so nothing the user
   * already has is touched.
   * @param folderTitle The new folder's name.
   * @param imported What was read.
   * @returns Returns how many bookmarks were imported.
   */
  public async import(folderTitle: string, imported: ReadonlyArray<ImportedBookmark>): Promise<number> {
    const statements: Array<SqliteStatement> = [];
    let count: number = 0;
    const folderId: string = this.newId();
    const add: (parentId: string, nodes: ReadonlyArray<ImportedBookmark>) => void = (
      parentId: string,
      nodes: ReadonlyArray<ImportedBookmark>,
    ): void => {
      nodes.forEach((node: ImportedBookmark, position: number): void => {
        const id: string = this.newId();
        const isFolder: boolean = node.url === undefined;
        statements.push({
          sql: 'INSERT INTO bookmarks (profile_id, id, parent_id, kind, title, url, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          parameters: [
            this.profileId,
            id,
            parentId,
            isFolder ? BookmarkKind.Folder : BookmarkKind.Bookmark,
            node.title === '' ? (node.url ?? 'Folder') : node.title,
            node.url ?? null,
            position,
            this.now(),
          ],
        });
        if (isFolder) {
          add(id, node.children);
        } else {
          count++;
        }
      });
    };
    statements.push({
      sql: 'INSERT INTO bookmarks (profile_id, id, parent_id, kind, title, url, position, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)',
      parameters: [
        this.profileId,
        folderId,
        BookmarkFolderId.Root,
        BookmarkKind.Folder,
        folderTitle,
        this.childrenOf(BookmarkFolderId.Root).length,
        this.now(),
      ],
    });
    add(folderId, imported);
    await this.database.transaction(statements);
    await this.load();
    return count;
  }

  private async insert(nodes: ReadonlyArray<Pick<BookmarkRow, 'parentId' | 'kind' | 'title' | 'url'>>): Promise<void> {
    await this.database.transaction(
      nodes.map((node: Pick<BookmarkRow, 'parentId' | 'kind' | 'title' | 'url'>): SqliteStatement => ({
        sql: 'INSERT INTO bookmarks (profile_id, id, parent_id, kind, title, url, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        parameters: [
          this.profileId,
          this.newId(),
          node.parentId ?? BookmarkFolderId.Root,
          node.kind,
          node.title,
          node.url ?? null,
          this.childrenOf(node.parentId ?? BookmarkFolderId.Root).length,
          this.now(),
        ],
      })),
    );
  }

  private childrenOf(parentId: string): Array<BookmarkRow> {
    return this.rows
      .filter((row: BookmarkRow): boolean => row.parentId === parentId)
      .sort((a: BookmarkRow, b: BookmarkRow): number => a.position - b.position);
  }

  private descendantsOf(id: string): Set<string> {
    const found: Set<string> = new Set<string>();
    const pending: Array<string> = [id];
    while (pending.length > 0) {
      const next: string | undefined = pending.pop();
      for (const child of this.rows.filter((row: BookmarkRow): boolean => row.parentId === next)) {
        if (!found.has(child.id)) {
          found.add(child.id);
          pending.push(child.id);
        }
      }
    }
    return found;
  }

  private require(id: string): BookmarkRow {
    const row: BookmarkRow | undefined = this.rows.find((candidate: BookmarkRow): boolean => candidate.id === id);
    if (row === undefined) {
      throw new BookmarkError('There is no such bookmark.');
    }
    return row;
  }

  private requireFolder(id: string): void {
    if (this.require(id).kind !== BookmarkKind.Folder) {
      throw new BookmarkError('Bookmarks can only go in folders.');
    }
  }

  /** The node with an id, for tests and lookups. */
  public node(id: string): BookmarkNode | undefined {
    const search: (node: BookmarkNode) => BookmarkNode | undefined = (node: BookmarkNode): BookmarkNode | undefined =>
      node.id === id
        ? node
        : node.children.map(search).find((found: BookmarkNode | undefined): boolean => found !== undefined);
    return search(this.tree.root);
  }
}
