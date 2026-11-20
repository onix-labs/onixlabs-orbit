import type { DownloadSettings } from '../../downloads/download-settings';
import { downloadSettingsSchema } from '../../downloads/download-settings-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for a new download folder with the system's folder picker, and answers with the
 * settings, changed or not.
 */
export const chooseDownloadFolderContract: InvokeContract<EmptyRequest, DownloadSettings> = {
  channel: IpcChannel.DownloadsChooseFolder,
  request: emptyRequestSchema,
  response: downloadSettingsSchema,
};
