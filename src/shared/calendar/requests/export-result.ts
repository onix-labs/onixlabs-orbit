/**
 * A calendar written out as an .ics file.
 */
export interface ExportResult {
  readonly fileName: string;
  readonly text: string;
}
