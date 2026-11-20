import type { GmailMessageRefDto } from './gmail-message-ref-dto';

/**
 * One message a history record mentions.
 */
export interface GmailHistoryChangeDto {
  readonly message: GmailMessageRefDto;
}
