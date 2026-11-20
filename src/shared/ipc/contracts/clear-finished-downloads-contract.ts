import type { DownloadList } from '../../downloads/download-list';
import { downloadListSchema } from '../../downloads/download-list-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes every finished download from the list. The files stay where they are.
 */
export const clearFinishedDownloadsContract: InvokeContract<EmptyRequest, DownloadList> = {
  channel: IpcChannel.DownloadsClearFinished,
  request: emptyRequestSchema,
  response: downloadListSchema,
};
