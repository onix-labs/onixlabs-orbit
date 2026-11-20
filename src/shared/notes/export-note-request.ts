import type { NoteExportFormat } from './note-export-format';
import type { NoteId } from './note-id';

/**
 * Exports one note to a file the user chooses.
 */
export interface ExportNoteRequest {
  readonly id: NoteId;
  readonly format: NoteExportFormat;
}
