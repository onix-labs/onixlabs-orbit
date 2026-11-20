import { historyEntryRequestSchema } from '../../browser/history-entry-request-schema';
import type { HistoryEntryRequest } from '../../browser/history-entry-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes one visit from the history.
 */
export const removeHistoryEntryContract: InvokeContract<HistoryEntryRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserRemoveHistoryEntry,
  request: historyEntryRequestSchema,
  response: emptyResponseSchema,
};
