import type { ExportFormat } from './export-format';

/**
 * Exports the whole activity log to a file the user picks.
 */
export interface ExportActivityRequest {
  readonly format: ExportFormat;
}
