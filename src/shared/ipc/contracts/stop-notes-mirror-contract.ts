import type { NotesMirrorStatus } from '../../notes/notes-mirror-status';
import { notesMirrorStatusSchema } from '../../notes/notes-mirror-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Stops keeping the plain-file copy of the notes. The files already written stay where they are.
 */
export const stopNotesMirrorContract: InvokeContract<EmptyRequest, NotesMirrorStatus> = {
  channel: IpcChannel.NotesStopMirror,
  request: emptyRequestSchema,
  response: notesMirrorStatusSchema,
};
