import type { DownloadSettings } from '../../downloads/download-settings';
import { downloadSettingsSchema } from '../../downloads/download-settings-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that the download settings changed.
 */
export const downloadSettingsChangedContract: EventContract<DownloadSettings> = {
  channel: IpcChannel.DownloadsSettingsChanged,
  payload: downloadSettingsSchema,
};
