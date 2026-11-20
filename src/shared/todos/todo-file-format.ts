/**
 * A file format to-dos can be exported to and imported from.
 */
export enum TodoFileFormat {
  /** Everything Orbit knows, for a backup or another Orbit. */
  Json = 'json',
  /** One row per to-do, for spreadsheets and other apps. */
  Csv = 'csv',
  /** Checklists, for notes apps and plain text. */
  Markdown = 'markdown',
}
