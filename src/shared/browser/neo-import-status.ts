/**
 * How an import from Neo ended.
 */
export enum NeoImportStatus {
  Imported = 'imported',
  /** Neo's data was not in the folder looked in. */
  NotFound = 'not-found',
  /** The user closed the folder chooser. */
  Cancelled = 'cancelled',
}
