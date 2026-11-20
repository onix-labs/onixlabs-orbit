import type { DownloadList } from '../../downloads/download-list';
import { downloadListSchema } from '../../downloads/download-list-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads every download, newest first.
 */
export const listDownloadsContract: InvokeContract<EmptyRequest, DownloadList> = {
  channel: IpcChannel.DownloadsList,
  request: emptyRequestSchema,
  response: downloadListSchema,
};
