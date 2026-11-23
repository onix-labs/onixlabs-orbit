import type { MailMessageSummary } from './mail-message-summary';

/**
 * What the accounts' own searches found.
 */
export interface ServerSearchResult {
  readonly messages: ReadonlyArray<MailMessageSummary>;
  /** Whether an account couldn't be reached, so only mail on this computer was searched for it. */
  readonly isPartial: boolean;
}
