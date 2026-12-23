import { join, posix } from 'node:path';

import { deriveTitle } from '@shared/notes/derive-title';
import type { Attachment } from '@shared/notes/attachment';
import { ImportSource } from '@shared/notes/import-source';
import type { ImportResult } from '@shared/notes/import-result';
import { noteLimits } from '@shared/notes/note-limits';
import { NoteState } from '@shared/notes/note-state';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import { normalizeTags } from '@shared/notes/normalize-tags';
import { titleKey } from '@shared/notes/title-key';

import { ImageTypes } from '../attachments/image-types';
import type { AttachmentStore } from '../attachments/attachment-store';
import type { Clock } from '../clock';
import { createNoteId } from '../create-note-id';
import type { FileEntry } from '../files/file-entry';
import type { FileStats } from '../files/file-stats';
import { isInsideFolder } from '../files/is-inside-folder';
import type { NoteFiles } from '../files/note-files';
import type { NoteStore } from '../storage/note-store';
import type { NotebookStore } from '../storage/notebook-store';
import type { FrontMatter } from './front-matter';
import { htmlToMarkdown } from './html-to-markdown';
import type { ImportDraft } from './import-draft';
import type { ImportMetadata } from './import-metadata';
import { inlineTags } from './inline-tags';
import { parseCsv } from './parse-csv';
import { parseFrontMatter } from './parse-front-matter';
import { VaultLinks } from './vault-links';

const noteExtensions: ReadonlySet<string> = new Set<string>(['md', 'markdown', 'txt', 'html', 'htm']);
const maximumFiles: number = 50_000;
const maximumDepth: number = 32;
/** Notion ends every exported name with the page's id: "Trip plan 0f3c…9a1b". */
const notionId: RegExp = /\s+[0-9a-f]{32}$/i;
const markdownLink: RegExp = /(!?)\[([^\]\n]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"\n]*")?\s*\)/g;
const embed: RegExp = /!\[\[([^[\]\n|]+)(?:\|[^[\]\n]*)?\]\]/g;
const createdKeys: ReadonlyArray<string> = [
  'created',
  'date',
  'created_at',
  'createdat',
  'created time',
  'date created',
];
const updatedKeys: ReadonlyArray<string> = [
  'updated',
  'modified',
  'lastmod',
  'updated_at',
  'updatedat',
  'last_modified',
  'last edited time',
  'last modified',
];
const tagKeys: ReadonlyArray<string> = ['tags', 'tag', 'keywords', 'labels', 'categories'];

/**
 * Imports a folder of existing notes, once: Markdown, text and HTML files become notes, folders
 * become notebooks (the chosen folder itself the top one), front matter gives titles, tags and
 * dates (the files' own dates otherwise), and images the notes refer to are kept as attachments.
 * For a Notion export it also strips Notion's ids from names, takes tags and dates from database
 * CSVs and page properties, and turns links between pages into `[[links]]`. For an Obsidian vault
 * it points links by file name, path, alias or heading at the note's title, and takes the tags
 * written in the text.
 *
 * Every path an imported note refers to is resolved inside the chosen folder; anything that would
 * reach outside it is left as it was and never read. Links and symbolic links are not followed.
 */
export class NoteImporter {
  private readonly types: ImageTypes = new ImageTypes();

  public constructor(
    private readonly files: NoteFiles,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly clock: Clock,
  ) {}

  /**
   * @param root The folder.
   * @param source A plain folder, or a Notion export.
   * @param rootName The top notebook's name; the folder's own name by default.
   */
  public async importFolder(root: string, source: ImportSource, rootName?: string): Promise<ImportResult> {
    const isNotion: boolean = source === ImportSource.Notion;
    const skipped: Array<string> = [];
    const paths: ReadonlyArray<string> = await this.scan(root, skipped);
    const images: ReadonlySet<string> = new Set<string>(
      paths.filter((path: string): boolean => this.types.extensionOf(path) !== undefined),
    );
    const metadata: ReadonlyMap<string, ReadonlyMap<string, ImportMetadata>> = isNotion
      ? await this.readNotionDatabases(root, paths)
      : new Map<string, ReadonlyMap<string, ImportMetadata>>();
    const isVault: boolean = !isNotion && (await this.isObsidianVault(root));
    const drafts: Array<ImportDraft> = [];
    for (const path of paths) {
      const extension: string = posix.extname(path).slice(1).toLowerCase();
      if (noteExtensions.has(extension)) {
        const draft: ImportDraft | undefined = await this.draft(
          root,
          path,
          extension,
          isNotion,
          isVault,
          metadata,
          skipped,
        );
        if (draft !== undefined) {
          drafts.push(draft);
        }
      } else if (!images.has(path) && !(isNotion && extension === 'csv')) {
        skipped.push(`${path}: not a note`);
      }
    }
    const titles: ReadonlyMap<string, string> = new Map<string, string>(
      drafts.map((draft: ImportDraft): [string, string] => [draft.path, deriveTitle(draft.customTitle, draft.body)]),
    );
    const links: VaultLinks | undefined = isNotion ? undefined : new VaultLinks(drafts, titles);
    const folders: Map<string, NotebookId> = new Map<string, NotebookId>();
    const kept: Map<string, Attachment> = new Map<string, Attachment>();
    const now: string = this.clock.now().toISOString();
    const topName: string = rootName ?? root.split(/[\\/]/).filter(Boolean).at(-1) ?? 'Imported';
    let notebooks: number = 0;
    for (const draft of drafts) {
      const before: number = folders.size;
      const notebookId: NotebookId = await this.notebookFor(topName, posix.dirname(draft.path), folders, isNotion, now);
      notebooks += folders.size - before;
      const body: string = await this.rewriteLinks(
        root,
        links === undefined ? draft : { ...draft, body: links.rewrite(draft.body, draft.path) },
        images,
        titles,
        kept,
      );
      await this.notes.save({
        id: createNoteId(),
        notebookId,
        customTitle: draft.customTitle,
        body,
        tags: draft.tags,
        isPinned: false,
        state: NoteState.Active,
        createdAt: draft.createdAt,
        updatedAt: draft.updatedAt,
        trashedAt: undefined,
      });
    }
    return { notebooks, notes: drafts.length, attachments: kept.size, skipped };
  }

  /** Obsidian keeps a vault's settings in a hidden folder at its top. */
  private async isObsidianVault(root: string): Promise<boolean> {
    return (await this.files.list(root)).some(
      (entry: FileEntry): boolean => entry.isDirectory && entry.name === '.obsidian',
    );
  }

  /** Lists the files under the root, relative to it with `/` between folders. */
  private async scan(root: string, skipped: Array<string>): Promise<ReadonlyArray<string>> {
    const found: Array<string> = [];
    const visit: (folder: string, depth: number) => Promise<void> = async (
      folder: string,
      depth: number,
    ): Promise<void> => {
      if (depth > maximumDepth) {
        skipped.push(`${folder}: folders nested too deeply`);
        return;
      }
      const entries: ReadonlyArray<FileEntry> = await this.files.list(join(root, ...folder.split('/').filter(Boolean)));
      for (const entry of [...entries].sort((left: FileEntry, right: FileEntry): number =>
        left.name.localeCompare(right.name),
      )) {
        const path: string = folder === '' ? entry.name : `${folder}/${entry.name}`;
        if (entry.name.startsWith('.') || entry.name === '__MACOSX' || entry.name === 'node_modules') {
          continue;
        }
        if (found.length >= maximumFiles) {
          skipped.push(`${path}: more than ${String(maximumFiles)} files`);
          return;
        }
        if (entry.isDirectory) {
          await visit(path, depth + 1);
        } else if (entry.isFile) {
          found.push(path);
        }
      }
    };
    await visit('', 0);
    return found;
  }

  private async draft(
    root: string,
    path: string,
    extension: string,
    isNotion: boolean,
    isVault: boolean,
    metadata: ReadonlyMap<string, ReadonlyMap<string, ImportMetadata>>,
    skipped: Array<string>,
  ): Promise<ImportDraft | undefined> {
    const file: string = join(root, ...path.split('/'));
    const stats: FileStats | undefined = await this.files.stat(file);
    if (stats === undefined || stats.size > noteLimits.bodyLength) {
      skipped.push(`${path}: too large`);
      return undefined;
    }
    let text: string;
    try {
      text = await this.files.readText(file);
    } catch {
      skipped.push(`${path}: could not be read`);
      return undefined;
    }
    const isHtml: boolean = extension === 'html' || extension === 'htm';
    const front: FrontMatter = isHtml ? { attributes: new Map(), body: htmlToMarkdown(text) } : parseFrontMatter(text);
    const body: string = front.body.replace(/\r\n/g, '\n');
    const stem: string = this.cleanName(posix.basename(path, posix.extname(path)), isNotion);
    const typedTitle: string | undefined = this.single(front.attributes.get('title'));
    const startsWithHeading: boolean = /^\s*#{1,6}\s+\S/.test(body);
    const customTitle: string = (typedTitle ?? (startsWithHeading ? '' : stem)).slice(0, noteLimits.titleLength);
    const properties: ReadonlyMap<string, string> = isNotion ? this.notionProperties(body) : new Map<string, string>();
    const row: ImportMetadata | undefined = metadata
      .get(posix.dirname(path))
      ?.get(titleKey(deriveTitle(customTitle, body)));
    const tags: ReadonlyArray<string> = normalizeTags([
      ...this.list(tagKeys.map((key: string): string | ReadonlyArray<string> | undefined => front.attributes.get(key))),
      ...this.list(tagKeys.map((key: string): string | undefined => properties.get(key))),
      ...(row?.tags ?? []),
      ...(isVault ? inlineTags(body) : []),
    ]);
    const createdAt: string =
      this.date(
        createdKeys.map((key: string): string | ReadonlyArray<string> | undefined => front.attributes.get(key)),
      ) ??
      this.date(createdKeys.map((key: string): string | undefined => properties.get(key))) ??
      row?.createdAt ??
      this.earliest(stats);
    const updatedAt: string =
      this.date(
        updatedKeys.map((key: string): string | ReadonlyArray<string> | undefined => front.attributes.get(key)),
      ) ??
      this.date(updatedKeys.map((key: string): string | undefined => properties.get(key))) ??
      row?.updatedAt ??
      stats.modifiedAt.toISOString();
    return {
      path,
      customTitle,
      body,
      tags,
      aliases: this.list([front.attributes.get('aliases'), front.attributes.get('alias')]).map(
        (alias: string): string => alias.trim(),
      ),
      createdAt,
      updatedAt: updatedAt < createdAt ? createdAt : updatedAt,
    };
  }

  /**
   * Notion writes a database as `Name <id>.csv` beside a folder `Name <id>` holding a page per
   * row. Answers, for each such folder, each row's tags and dates by the row's title.
   */
  private async readNotionDatabases(
    root: string,
    paths: ReadonlyArray<string>,
  ): Promise<ReadonlyMap<string, ReadonlyMap<string, ImportMetadata>>> {
    const databases: Map<string, ReadonlyMap<string, ImportMetadata>> = new Map<
      string,
      ReadonlyMap<string, ImportMetadata>
    >();
    for (const path of paths.filter((each: string): boolean => each.toLowerCase().endsWith('.csv'))) {
      const stats: FileStats | undefined = await this.files.stat(join(root, ...path.split('/')));
      if (stats === undefined || stats.size > noteLimits.bodyLength) {
        continue;
      }
      const rows: ReadonlyArray<ReadonlyArray<string>> = parseCsv(
        await this.files.readText(join(root, ...path.split('/'))),
      );
      const [header, ...body]: ReadonlyArray<ReadonlyArray<string>> = rows;
      if (header === undefined) {
        continue;
      }
      const columns: ReadonlyArray<string> = header.map((name: string): string => name.trim().toLowerCase());
      const column: (keys: ReadonlyArray<string>) => number = (keys: ReadonlyArray<string>): number =>
        columns.findIndex((name: string): boolean => keys.includes(name));
      const tagColumn: number = column(tagKeys);
      const createdColumn: number = column(createdKeys);
      const updatedColumn: number = column(updatedKeys);
      const byTitle: Map<string, ImportMetadata> = new Map<string, ImportMetadata>();
      for (const row of body) {
        const title: string = row[0]?.trim() ?? '';
        if (title === '') {
          continue;
        }
        byTitle.set(titleKey(title), {
          tags: tagColumn < 0 ? [] : this.list([row[tagColumn]]),
          createdAt: createdColumn < 0 ? undefined : this.date([row[createdColumn]]),
          updatedAt: updatedColumn < 0 ? undefined : this.date([row[updatedColumn]]),
        });
      }
      databases.set(path.slice(0, -'.csv'.length).replace(/_all$/, ''), byTitle);
    }
    return databases;
  }

  /** A Notion database row's page lists its properties under its heading: `Tags: a, b`. */
  private notionProperties(body: string): ReadonlyMap<string, string> {
    const properties: Map<string, string> = new Map<string, string>();
    const lines: ReadonlyArray<string> = body.split('\n');
    let at: number = lines.findIndex((line: string): boolean => line.trim() !== '');
    if (at < 0 || !/^#\s/.test(lines[at] ?? '')) {
      return properties;
    }
    for (at += 1; at < lines.length; at++) {
      const line: string = lines[at] ?? '';
      if (line.trim() === '' && properties.size === 0) {
        continue;
      }
      const match: RegExpExecArray | null = /^([A-Za-z][\w ]{0,40}):\s+(.+)$/.exec(line);
      if (match?.[1] === undefined || match[2] === undefined) {
        break;
      }
      properties.set(match[1].trim().toLowerCase(), match[2].trim());
    }
    return properties;
  }

  private async notebookFor(
    topName: string,
    folder: string,
    folders: Map<string, NotebookId>,
    isNotion: boolean,
    now: string,
  ): Promise<NotebookId> {
    const key: string = folder === '.' ? '' : folder;
    const known: NotebookId | undefined = folders.get(key);
    if (known !== undefined) {
      return known;
    }
    const parent: NotebookId | undefined =
      key === '' ? undefined : await this.notebookFor(topName, posix.dirname(key), folders, isNotion, now);
    const name: string = this.cleanName(key === '' ? topName : posix.basename(key), isNotion);
    const notebook: Notebook = await this.notebooks.create(
      name.slice(0, noteLimits.notebookNameLength) || 'Imported',
      parent,
      now,
    );
    folders.set(key, notebook.id);
    return notebook.id;
  }

  private async rewriteLinks(
    root: string,
    draft: ImportDraft,
    images: ReadonlySet<string>,
    titles: ReadonlyMap<string, string>,
    kept: Map<string, Attachment>,
  ): Promise<string> {
    const folder: string = posix.dirname(draft.path);
    const replacements: Map<string, string> = new Map<string, string>();
    for (const match of draft.body.matchAll(markdownLink)) {
      const whole: string = match[0];
      const [, bang, label, href]: ReadonlyArray<string | undefined> = match;
      if (href === undefined || replacements.has(whole)) {
        continue;
      }
      const target: string | undefined = this.resolve(root, folder, href);
      if (target === undefined) {
        continue;
      }
      if (bang === '!' && images.has(target)) {
        const attachment: Attachment | undefined = await this.keep(root, target, kept);
        if (attachment !== undefined) {
          replacements.set(whole, `![${label ?? ''}](attachment:${attachment.id})`);
        }
      } else if (bang === '' && titles.has(target)) {
        const title: string = titles.get(target) ?? '';
        const text: string = (label ?? '').trim();
        replacements.set(whole, text === '' || text === title ? `[[${title}]]` : `[[${title}|${text}]]`);
      }
    }
    for (const match of draft.body.matchAll(embed)) {
      const whole: string = match[0];
      const name: string | undefined = match[1];
      if (name === undefined || replacements.has(whole)) {
        continue;
      }
      const target: string | undefined = this.resolveEmbed(root, folder, name.trim(), images);
      const attachment: Attachment | undefined = target === undefined ? undefined : await this.keep(root, target, kept);
      if (attachment !== undefined) {
        replacements.set(whole, `![${posix.basename(name.trim())}](attachment:${attachment.id})`);
      }
    }
    let body: string = draft.body;
    for (const [from, to] of replacements) {
      body = body.split(from).join(to);
    }
    return body;
  }

  /** Resolves a relative link against the note's folder; `undefined` for addresses and escapes. */
  private resolve(root: string, folder: string, href: string): string | undefined {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#') || href.startsWith('/')) {
      return undefined;
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(href.replace(/[?#].*$/, ''));
    } catch {
      return undefined;
    }
    const target: string = posix.normalize(posix.join(folder === '.' ? '' : folder, decoded.replace(/\\/g, '/')));
    return target.startsWith('..') || !isInsideFolder(root, target) ? undefined : target;
  }

  /** Obsidian's `![[image.png]]`: next to the note, else the only image of that name anywhere. */
  private resolveEmbed(root: string, folder: string, name: string, images: ReadonlySet<string>): string | undefined {
    const beside: string | undefined = this.resolve(root, folder, encodeURIComponent(name).replace(/%2F/g, '/'));
    if (beside !== undefined && images.has(beside)) {
      return beside;
    }
    const matches: ReadonlyArray<string> = [...images].filter(
      (image: string): boolean => image === name || image.endsWith(`/${name}`),
    );
    return matches.length === 1 ? matches[0] : undefined;
  }

  private async keep(root: string, path: string, kept: Map<string, Attachment>): Promise<Attachment | undefined> {
    const known: Attachment | undefined = kept.get(path);
    if (known !== undefined) {
      return known;
    }
    try {
      const attachment: Attachment | undefined = await this.attachments.addFile(join(root, ...path.split('/')));
      if (attachment !== undefined) {
        kept.set(path, attachment);
      }
      return attachment;
    } catch {
      return undefined;
    }
  }

  private cleanName(name: string, isNotion: boolean): string {
    const clean: string = (isNotion ? name.replace(notionId, '') : name).replace(/_all$/, '').trim();
    return clean === '' ? 'Untitled' : clean;
  }

  private single(value: string | ReadonlyArray<string> | undefined): string | undefined {
    const text: string | undefined = typeof value === 'string' ? value : value?.[0];
    return text === undefined || text.trim() === '' ? undefined : text.trim();
  }

  private list(values: ReadonlyArray<string | ReadonlyArray<string> | undefined>): ReadonlyArray<string> {
    return values.flatMap((value: string | ReadonlyArray<string> | undefined): ReadonlyArray<string> => {
      if (value === undefined) {
        return [];
      }
      return typeof value === 'string' ? value.split(/[,;]/) : value;
    });
  }

  private date(values: ReadonlyArray<string | ReadonlyArray<string> | undefined>): string | undefined {
    for (const value of values) {
      const text: string | undefined = this.single(value);
      const time: number = text === undefined ? Number.NaN : Date.parse(text.replace(/\s*\(.*\)$/, ''));
      if (Number.isFinite(time)) {
        return new Date(time).toISOString();
      }
    }
    return undefined;
  }

  private earliest(stats: FileStats): string {
    const created: number = stats.createdAt.getTime();
    const modified: number = stats.modifiedAt.getTime();
    return new Date(created > 0 && created < modified ? created : modified).toISOString();
  }
}
