import type { NotesMirrorStatus } from '../../notes/notes-mirror-status';
import { notesMirrorStatusSchema } from '../../notes/notes-mirror-status-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window the plain-file copy of the notes was written, moved, stopped or failed.
 */
export const notesMirrorChangedContract: EventContract<NotesMirrorStatus> = {
  channel: IpcChannel.NotesMirrorChanged,
  payload: notesMirrorStatusSchema,
};
