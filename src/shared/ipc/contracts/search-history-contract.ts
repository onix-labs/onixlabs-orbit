import type { HistoryEntry } from '../../browser/history-entry';
import { historyEntriesSchema } from '../../browser/history-entries-schema';
import { historyQuerySchema } from '../../browser/history-query-schema';
import type { HistoryQuery } from '../../browser/history-query';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Searches the history, newest first.
 */
export const searchHistoryContract: InvokeContract<HistoryQuery, ReadonlyArray<HistoryEntry>> = {
  channel: IpcChannel.BrowserSearchHistory,
  request: historyQuerySchema,
  response: historyEntriesSchema,
};
