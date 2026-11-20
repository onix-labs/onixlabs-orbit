/**
 * What an import brought in.
 */
export interface ImportResult {
  readonly notebooks: number;
  readonly notes: number;
  readonly attachments: number;
  /** Files that were left out, relative to the folder chosen, with the reason. */
  readonly skipped: ReadonlyArray<string>;
}
