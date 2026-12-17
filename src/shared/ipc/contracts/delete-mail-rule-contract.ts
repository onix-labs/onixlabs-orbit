import type { MailRuleRef } from '../../mail/mailbox-settings/mail-rule-ref';
import { mailRuleRefSchema } from '../../mail/mailbox-settings/mail-rule-ref-schema';
import type { MailboxSettingsResult } from '../../mail/mailbox-settings/mailbox-settings-result';
import { mailboxSettingsResultSchema } from '../../mail/mailbox-settings/mailbox-settings-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes one of an account’s rules at its service.
 */
export const deleteMailRuleContract: InvokeContract<MailRuleRef, MailboxSettingsResult> = {
  channel: IpcChannel.MailDeleteRule,
  request: mailRuleRefSchema,
  response: mailboxSettingsResultSchema,
};
