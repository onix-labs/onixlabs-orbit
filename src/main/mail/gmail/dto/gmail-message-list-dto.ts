import type { GmailMessageRefDto } from './gmail-message-ref-dto';

/**
 * A page of `messages.list`.
 */
export interface GmailMessageListDto {
  readonly messages?: ReadonlyArray<GmailMessageRefDto> | undefined;
  readonly nextPageToken?: string | undefined;
}
