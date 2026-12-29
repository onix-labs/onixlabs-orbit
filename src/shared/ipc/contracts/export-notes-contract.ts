import * as z from 'zod';

import type { ExportNotesRequest } from '../../notes/export-notes-request';
import { exportNotesRequestSchema } from '../../notes/export-notes-request-schema';
import type { ExportResult } from '../../notes/export-result';
import { exportResultSchema } from '../../notes/export-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets the user choose a folder and writes a notebook, or every note, to it as Markdown files with their images.
 */
export const exportNotesContract: InvokeContract<ExportNotesRequest, ExportResult | undefined> = {
  channel: IpcChannel.NotesExport,
  request: exportNotesRequestSchema,
  response: z.union([exportResultSchema, z.undefined()]),
};
