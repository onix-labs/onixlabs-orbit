import type { DownloadList } from '../../downloads/download-list';
import { downloadListSchema } from '../../downloads/download-list-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window the whole list, after downloads were removed from it.
 */
export const downloadListChangedContract: EventContract<DownloadList> = {
  channel: IpcChannel.DownloadsListChanged,
  payload: downloadListSchema,
};
