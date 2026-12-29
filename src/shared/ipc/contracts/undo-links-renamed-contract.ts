import * as z from 'zod';

import type { UndoLinksRenamedRequest } from '../../notes/undo-links-renamed-request';
import { undoLinksRenamedRequestSchema } from '../../notes/undo-links-renamed-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Undoes a rename and the link changes it made, as one step. Notes changed since are left as they
 * are. Answers how many notes were put back.
 */
export const undoLinksRenamedContract: InvokeContract<UndoLinksRenamedRequest, number> = {
  channel: IpcChannel.NotesUndoLinksRenamed,
  request: undoLinksRenamedRequestSchema,
  response: z.number().int().nonnegative(),
};
