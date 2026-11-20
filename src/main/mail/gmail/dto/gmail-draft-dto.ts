import type { GmailMessageRefDto } from './gmail-message-ref-dto';

/**
 * A created draft.
 */
export interface GmailDraftDto {
  readonly id: string;
  readonly message: GmailMessageRefDto;
}
