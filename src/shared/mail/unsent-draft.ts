import type { LocalDraftId } from './local-draft-id';
import type { MailMessageId } from './mail-message-id';
import type { OutgoingMail } from './outgoing-mail';

/**
 * A message the user was writing when Orbit last closed, kept on this computer, to carry on with.
 * Its files were not kept: they are added again.
 */
export interface UnsentDraft {
  readonly localId: LocalDraftId;
  readonly remoteId?: MailMessageId | undefined;
  readonly mail: OutgoingMail;
  /** When it was last saved, as an ISO date and time. */
  readonly savedAt: string;
}
