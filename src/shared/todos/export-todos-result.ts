/**
 * Whether an export was saved, and the file's name (never its folder, which stays in the main
 * process).
 */
export interface ExportTodosResult {
  readonly isSaved: boolean;
  readonly fileName?: string | undefined;
}
