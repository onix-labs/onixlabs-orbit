import type { NeoDockCandidate } from '@shared/browser/neo-dock-candidate';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { NeoImportRequest } from '@shared/browser/neo-import-request';
import type { NeoImportResult } from '@shared/browser/neo-import-result';
import { NeoImportStatus } from '@shared/browser/neo-import-status';

import type { AppLogger } from '../../logging/app-logger';
import type { BookmarkStore } from '../bookmarks/bookmark-store';
import type { FileChooser } from '../bookmarks/file-chooser';
import { flattenBookmarks } from '../bookmarks/flatten-bookmarks';
import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import type { HistoryStore } from '../history/history-store';
import type { ImportedVisit } from '../history/imported-visit';
import { hostOf } from '../host-of';
import { isWebUrl } from '../is-web-url';
import type { NeoBookmark } from './neo-bookmark';
import type { NeoData } from './neo-data';
import type { NeoDockedApp } from './neo-docked-app';
import type { NeoFiles } from './neo-files';
import type { NeoVisit } from './neo-visit';
import { readNeoData } from './read-neo-data';

const folderTitle: string = 'Imported from Neo';
const longestName: number = 80;

/**
 * A one-off import from Neo, the pilot Orbit replaces: its bookmarks go into a new "Imported from
 * Neo" folder at the end of the bookmarks, and its history into Orbit's, leaving out visits already
 * there. Neo's folder is only ever read. Its docked apps are not docked here: they are offered back
 * to the window, which docks the ones the user picks (the dock is its own part).
 */
export class NeoImporter {
  /**
   * @param files Reads Neo's folder.
   * @param chooser Asks for another folder when Neo's isn't where it is expected.
   * @param bookmarks Orbit's bookmarks.
   * @param history Orbit's history.
   * @param neoFolder Where Neo keeps its data.
   * @param logger Where the outcome is logged.
   */
  public constructor(
    private readonly files: NeoFiles,
    private readonly chooser: FileChooser,
    private readonly bookmarks: BookmarkStore,
    private readonly history: HistoryStore,
    private readonly neoFolder: string,
    private readonly logger: AppLogger,
  ) {}

  public async import(request: NeoImportRequest): Promise<NeoImportResult> {
    const folder: string | undefined = request.chooseFolder
      ? await this.chooser.chooseFolder('Choose Neo’s data folder')
      : this.neoFolder;
    if (folder === undefined) {
      return this.nothing(NeoImportStatus.Cancelled, this.neoFolder);
    }
    const data: NeoData = await readNeoData(this.files, folder);
    if (!data.isFound) {
      return this.nothing(NeoImportStatus.NotFound, folder);
    }
    // Addresses Orbit already has a bookmark for are left out, so importing again adds nothing.
    const kept: ReadonlySet<string> = new Set<string>(
      flattenBookmarks(this.bookmarks.bookmarks).flatMap((node: BookmarkNode): Array<string> =>
        node.url === undefined ? [] : [node.url],
      ),
    );
    const everything: ReadonlyArray<ImportedBookmark> = toImportedBookmarks(data.bookmarks, new Set<string>());
    const imported: ReadonlyArray<ImportedBookmark> = toImportedBookmarks(data.bookmarks, kept);
    const bookmarks: number = imported.length === 0 ? 0 : await this.bookmarks.import(folderTitle, imported);
    const visits: ReadonlyArray<ImportedVisit> = data.visits.flatMap((visit: NeoVisit): Array<ImportedVisit> =>
      isWebUrl(visit.url) ? [{ url: visit.url, title: visit.title, visitedAt: visit.visitedAt }] : [],
    );
    const added: number = visits.length === 0 ? 0 : await this.history.importVisits(visits);
    this.logger.info('browser', `Imported ${String(bookmarks)} bookmarks and ${String(added)} visits from Neo.`);
    return {
      status: NeoImportStatus.Imported,
      folder,
      bookmarks,
      skippedBookmarks: countBookmarks(everything) - bookmarks,
      visits: added,
      skippedVisits: visits.length - added,
      dockedApps: toDockCandidates(data.dockedApps),
    };
  }

  private nothing(status: NeoImportStatus, folder: string): NeoImportResult {
    return { status, folder, bookmarks: 0, skippedBookmarks: 0, visits: 0, skippedVisits: 0, dockedApps: [] };
  }
}

// Only web addresses not already bookmarked are kept, as when importing a bookmarks file; folders
// left empty go too.
function toImportedBookmarks(
  nodes: ReadonlyArray<NeoBookmark>,
  kept: ReadonlySet<string>,
): ReadonlyArray<ImportedBookmark> {
  return nodes.flatMap((node: NeoBookmark): Array<ImportedBookmark> => {
    if (node.kind === 'folder') {
      const children: ReadonlyArray<ImportedBookmark> = toImportedBookmarks(node.children ?? [], kept);
      return children.length === 0 ? [] : [{ title: node.title, url: undefined, children }];
    }
    return node.url !== undefined && isWebUrl(node.url) && !kept.has(node.url)
      ? [{ title: node.title, url: node.url, children: [] }]
      : [];
  });
}

function countBookmarks(nodes: ReadonlyArray<ImportedBookmark>): number {
  return nodes.reduce(
    (total: number, node: ImportedBookmark): number =>
      total + (node.url === undefined ? countBookmarks(node.children) : 1),
    0,
  );
}

function toDockCandidates(apps: ReadonlyArray<NeoDockedApp>): ReadonlyArray<NeoDockCandidate> {
  const seen: Set<string> = new Set<string>();
  return apps.flatMap((app: NeoDockedApp): Array<NeoDockCandidate> => {
    const host: string | undefined = hostOf(app.baseUrl);
    if (host === undefined || seen.has(app.baseUrl)) {
      return [];
    }
    seen.add(app.baseUrl);
    const given: string = (app.name ?? app.title).trim();
    const name: string = given === '' ? host : given;
    return [{ name: name.slice(0, longestName), homeUrl: app.baseUrl, isMuted: app.muted === true }];
  });
}
