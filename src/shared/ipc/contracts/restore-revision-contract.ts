import type { Note } from '../../notes/note';
import { noteSchema } from '../../notes/note-schema';
import type { RestoreRevisionRequest } from '../../notes/restore-revision-request';
import { restoreRevisionRequestSchema } from '../../notes/restore-revision-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts an earlier version of a note back, keeping the current one as a revision.
 */
export const restoreRevisionContract: InvokeContract<RestoreRevisionRequest, Note> = {
  channel: IpcChannel.NotesRestoreRevision,
  request: restoreRevisionRequestSchema,
  response: noteSchema,
};
