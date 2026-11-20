import type { GmailHistoryDto } from './gmail-history-dto';

/**
 * A page of `history.list`.
 */
export interface GmailHistoryListDto {
  readonly history?: ReadonlyArray<GmailHistoryDto> | undefined;
  readonly historyId?: string | undefined;
  readonly nextPageToken?: string | undefined;
}
