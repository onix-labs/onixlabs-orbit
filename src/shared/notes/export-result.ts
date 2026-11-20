/**
 * Where an export went and what it wrote.
 */
export interface ExportResult {
  readonly path: string;
  readonly notes: number;
  readonly attachments: number;
}
