import type { SaveMailRuleRequest } from '../../mail/mailbox-settings/save-mail-rule-request';
import { saveMailRuleRequestSchema } from '../../mail/mailbox-settings/save-mail-rule-request-schema';
import type { MailboxSettingsResult } from '../../mail/mailbox-settings/mailbox-settings-result';
import { mailboxSettingsResultSchema } from '../../mail/mailbox-settings/mailbox-settings-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds a rule to an account at its service, or changes one.
 */
export const saveMailRuleContract: InvokeContract<SaveMailRuleRequest, MailboxSettingsResult> = {
  channel: IpcChannel.MailSaveRule,
  request: saveMailRuleRequestSchema,
  response: mailboxSettingsResultSchema,
};
