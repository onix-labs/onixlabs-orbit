import { notesChangedSchema } from '../../notes/notes-changed-schema';
import type { NotesChanged } from '../../notes/notes-changed';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells windows that notes changed outside them: an agent, another window or an import.
 */
export const notesChangedContract: EventContract<NotesChanged> = {
  channel: IpcChannel.NotesChanged,
  payload: notesChangedSchema,
};
