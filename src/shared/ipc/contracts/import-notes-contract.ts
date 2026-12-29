import * as z from 'zod';

import type { ImportNotesRequest } from '../../notes/import-notes-request';
import { importNotesRequestSchema } from '../../notes/import-notes-request-schema';
import type { ImportResult } from '../../notes/import-result';
import { importResultSchema } from '../../notes/import-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets the user choose a folder or a Notion export and imports it. Answers `undefined` when the user cancels.
 */
export const importNotesContract: InvokeContract<ImportNotesRequest, ImportResult | undefined> = {
  channel: IpcChannel.NotesImport,
  request: importNotesRequestSchema,
  response: z.union([importResultSchema, z.undefined()]),
};
