import type { NeoDockCandidate } from './neo-dock-candidate';
import type { NeoImportStatus } from './neo-import-status';

/**
 * What an import from Neo did: how many bookmarks and visits it brought over, how many it left out
 * as already in Orbit, and the docked apps it can offer.
 */
export interface NeoImportResult {
  readonly status: NeoImportStatus;
  /** The folder read, or looked in when nothing was found. */
  readonly folder: string;
  readonly bookmarks: number;
  /** Bookmarks left out because Orbit already has a bookmark for the address. */
  readonly skippedBookmarks: number;
  readonly visits: number;
  readonly skippedVisits: number;
  readonly dockedApps: ReadonlyArray<NeoDockCandidate>;
}
