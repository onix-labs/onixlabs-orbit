import type { ImportSource } from './import-source';

/**
 * Asks the main process to let the user choose something to import, then import it.
 */
export interface ImportNotesRequest {
  readonly source: ImportSource;
}
