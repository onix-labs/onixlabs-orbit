import * as z from 'zod';

import type { ExportNoteRequest } from '../../notes/export-note-request';
import { exportNoteRequestSchema } from '../../notes/export-note-request-schema';
import type { ExportResult } from '../../notes/export-result';
import { exportResultSchema } from '../../notes/export-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets the user choose a file and writes one note to it as Markdown, HTML or PDF.
 */
export const exportNoteContract: InvokeContract<ExportNoteRequest, ExportResult | undefined> = {
  channel: IpcChannel.NotesExportNote,
  request: exportNoteRequestSchema,
  response: z.union([exportResultSchema, z.undefined()]),
};
