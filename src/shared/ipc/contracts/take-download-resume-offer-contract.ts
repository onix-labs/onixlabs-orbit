import type { DownloadList } from '../../downloads/download-list';
import { downloadListSchema } from '../../downloads/download-list-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The downloads Orbit's last run left unfinished and that can carry on. Answers once per run, to the
 * first window that asks, so the user is offered them once rather than in every window; later asks
 * get an empty list.
 */
export const takeDownloadResumeOfferContract: InvokeContract<EmptyRequest, DownloadList> = {
  channel: IpcChannel.DownloadsTakeResumeOffer,
  request: emptyRequestSchema,
  response: downloadListSchema,
};
