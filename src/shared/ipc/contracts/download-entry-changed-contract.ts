import type { DownloadEntry } from '../../downloads/download-entry';
import { downloadEntrySchema } from '../../downloads/download-entry-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that a download started or changed. Progress is sent at most four times a
 * second per download; changes of state are sent at once.
 */
export const downloadEntryChangedContract: EventContract<DownloadEntry> = {
  channel: IpcChannel.DownloadsEntryChanged,
  payload: downloadEntrySchema,
};
