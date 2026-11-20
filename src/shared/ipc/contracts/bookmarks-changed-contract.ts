import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that the bookmark tree changed.
 */
export const bookmarksChangedContract: EventContract<Bookmarks> = {
  channel: IpcChannel.BrowserBookmarksChanged,
  payload: bookmarksSchema,
};
