import type { AccountRequest } from '../accounts/account-request';
import type { ActiveAutoReply } from '../mail/mailbox-settings/active-auto-reply';
import type { AutoReplyLoad } from '../mail/mailbox-settings/auto-reply-load';
import type { BlockSenderRequest } from '../mail/mailbox-settings/block-sender-request';
import type { MailRuleRef } from '../mail/mailbox-settings/mail-rule-ref';
import type { MailRulesLoad } from '../mail/mailbox-settings/mail-rules-load';
import type { MailboxSettingsResult } from '../mail/mailbox-settings/mailbox-settings-result';
import type { SaveAutoReplyRequest } from '../mail/mailbox-settings/save-auto-reply-request';
import type { SaveMailRuleRequest } from '../mail/mailbox-settings/save-mail-rule-request';
import type { SetMailRuleEnabledRequest } from '../mail/mailbox-settings/set-mail-rule-enabled-request';

/**
 * An account's out-of-office reply, rules and blocked senders, as its service (Outlook, Gmail)
 * keeps them. Changes answer how they went rather than throwing.
 */
export interface MailboxSettingsApi {
  getAutoReply(request: AccountRequest): Promise<AutoReplyLoad>;
  saveAutoReply(request: SaveAutoReplyRequest): Promise<MailboxSettingsResult>;
  /** The accounts whose reply is answering mail now. */
  listActiveAutoReplies(): Promise<ReadonlyArray<ActiveAutoReply>>;
  listRules(request: AccountRequest): Promise<MailRulesLoad>;
  saveRule(request: SaveMailRuleRequest): Promise<MailboxSettingsResult>;
  deleteRule(request: MailRuleRef): Promise<MailboxSettingsResult>;
  setRuleEnabled(request: SetMailRuleEnabledRequest): Promise<MailboxSettingsResult>;
  /** Adds a rule at the service that bins the sender's mail. */
  blockSender(request: BlockSenderRequest): Promise<MailboxSettingsResult>;
}
