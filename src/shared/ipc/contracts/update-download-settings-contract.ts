import type { DownloadSettings } from '../../downloads/download-settings';
import { downloadSettingsSchema } from '../../downloads/download-settings-schema';
import type { DownloadSettingsUpdate } from '../../downloads/download-settings-update';
import { downloadSettingsUpdateSchema } from '../../downloads/download-settings-update-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes some download settings, and answers with all of them.
 */
export const updateDownloadSettingsContract: InvokeContract<DownloadSettingsUpdate, DownloadSettings> = {
  channel: IpcChannel.DownloadsUpdateSettings,
  request: downloadSettingsUpdateSchema,
  response: downloadSettingsSchema,
};
