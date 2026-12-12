/**
 * Where a PDF of the calendar went: the saved file's name, or none when the user cancelled.
 */
export interface SavedPdfResult {
  readonly fileName?: string | undefined;
}
