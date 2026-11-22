import type { NotesMirrorStatus } from '../../notes/notes-mirror-status';
import { notesMirrorStatusSchema } from '../../notes/notes-mirror-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Answers where the plain-file copy of the notes is kept, and how it has been going.
 */
export const getNotesMirrorContract: InvokeContract<EmptyRequest, NotesMirrorStatus> = {
  channel: IpcChannel.NotesGetMirror,
  request: emptyRequestSchema,
  response: notesMirrorStatusSchema,
};
