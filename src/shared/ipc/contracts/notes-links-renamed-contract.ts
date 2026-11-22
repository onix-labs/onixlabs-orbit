import type { LinksRenamed } from '../../notes/links-renamed';
import { linksRenamedSchema } from '../../notes/links-renamed-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells windows that renaming a note brought the `[[links]]` to it up to date, so they can say so
 * and offer Undo.
 */
export const notesLinksRenamedContract: EventContract<LinksRenamed> = {
  channel: IpcChannel.NotesLinksRenamed,
  payload: linksRenamedSchema,
};
