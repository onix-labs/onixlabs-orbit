import type { GmailHistoryChangeDto } from './gmail-history-change-dto';

/**
 * One record of a mailbox's history.
 */
export interface GmailHistoryDto {
  /** The record's history id; records come oldest first. */
  readonly id?: string | undefined;
  readonly messagesAdded?: ReadonlyArray<GmailHistoryChangeDto> | undefined;
  readonly messagesDeleted?: ReadonlyArray<GmailHistoryChangeDto> | undefined;
  readonly labelsAdded?: ReadonlyArray<GmailHistoryChangeDto> | undefined;
  readonly labelsRemoved?: ReadonlyArray<GmailHistoryChangeDto> | undefined;
}
