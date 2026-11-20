import type { GmailPartDto } from './gmail-part-dto';

/**
 * A Gmail message, as `messages.get` returns it (`metadata` or `full`).
 */
export interface GmailMessageDto {
  readonly id: string;
  readonly threadId?: string | undefined;
  readonly labelIds?: ReadonlyArray<string> | undefined;
  readonly snippet?: string | undefined;
  /** Milliseconds since the epoch, as a string. */
  readonly internalDate?: string | undefined;
  readonly payload?: GmailPartDto | undefined;
}
