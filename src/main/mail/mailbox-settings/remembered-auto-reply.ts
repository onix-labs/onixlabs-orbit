import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';

/**
 * An account's out-of-office reply as last read, for Mail's banner, and when it was read.
 */
export interface RememberedAutoReply {
  readonly autoReply: AutoReply;
  readonly readAt: number;
}
