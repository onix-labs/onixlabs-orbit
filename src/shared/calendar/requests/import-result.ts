/**
 * How an import went.
 */
export interface ImportResult {
  readonly added: number;
  readonly updated: number;
  readonly skipped: number;
}
