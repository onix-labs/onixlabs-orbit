import type { NotesMirrorStatus } from '../../notes/notes-mirror-status';
import { notesMirrorStatusSchema } from '../../notes/notes-mirror-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for a folder with the system's picker and starts (or moves) the plain-file copy of
 * the notes there, in a new "Orbit Notes" folder inside it. A window never names the folder.
 */
export const chooseNotesMirrorFolderContract: InvokeContract<EmptyRequest, NotesMirrorStatus> = {
  channel: IpcChannel.NotesChooseMirrorFolder,
  request: emptyRequestSchema,
  response: notesMirrorStatusSchema,
};
