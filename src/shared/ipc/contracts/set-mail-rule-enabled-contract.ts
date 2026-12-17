import type { SetMailRuleEnabledRequest } from '../../mail/mailbox-settings/set-mail-rule-enabled-request';
import { setMailRuleEnabledRequestSchema } from '../../mail/mailbox-settings/set-mail-rule-enabled-request-schema';
import type { MailboxSettingsResult } from '../../mail/mailbox-settings/mailbox-settings-result';
import { mailboxSettingsResultSchema } from '../../mail/mailbox-settings/mailbox-settings-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Turns one of an account’s Outlook rules on or off.
 */
export const setMailRuleEnabledContract: InvokeContract<SetMailRuleEnabledRequest, MailboxSettingsResult> = {
  channel: IpcChannel.MailSetRuleEnabled,
  request: setMailRuleEnabledRequestSchema,
  response: mailboxSettingsResultSchema,
};
