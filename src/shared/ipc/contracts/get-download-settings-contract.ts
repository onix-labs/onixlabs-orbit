import type { DownloadSettings } from '../../downloads/download-settings';
import { downloadSettingsSchema } from '../../downloads/download-settings-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads how downloads are saved.
 */
export const getDownloadSettingsContract: InvokeContract<EmptyRequest, DownloadSettings> = {
  channel: IpcChannel.DownloadsGetSettings,
  request: emptyRequestSchema,
  response: downloadSettingsSchema,
};
