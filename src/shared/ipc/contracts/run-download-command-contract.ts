import type { DownloadCommandRequest } from '../../downloads/download-command-request';
import { downloadCommandRequestSchema } from '../../downloads/download-command-request-schema';
import type { DownloadList } from '../../downloads/download-list';
import { downloadListSchema } from '../../downloads/download-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Pauses, resumes, cancels, retries, opens, reveals, removes, keeps or discards one download, and
 * answers with the list as it now stands.
 */
export const runDownloadCommandContract: InvokeContract<DownloadCommandRequest, DownloadList> = {
  channel: IpcChannel.DownloadsRunCommand,
  request: downloadCommandRequestSchema,
  response: downloadListSchema,
};
