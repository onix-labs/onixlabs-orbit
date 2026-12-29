import * as z from 'zod';

import type { NoteRequest } from '../../notes/note-request';
import { noteRequestSchema } from '../../notes/note-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Prints one note through the system's print dialog, laid out as its PDF is.
 */
export const printNoteContract: InvokeContract<NoteRequest, boolean> = {
  channel: IpcChannel.NotesPrintNote,
  request: noteRequestSchema,
  response: z.boolean(),
};
