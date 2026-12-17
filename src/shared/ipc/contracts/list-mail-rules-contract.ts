import type { AccountRequest } from '../../accounts/account-request';
import { accountRequestSchema } from '../../accounts/account-request-schema';
import type { MailRulesLoad } from '../../mail/mailbox-settings/mail-rules-load';
import { mailRulesLoadSchema } from '../../mail/mailbox-settings/mail-rules-load-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads an account’s rules (Outlook’s rules, Gmail’s filters) from its service.
 */
export const listMailRulesContract: InvokeContract<AccountRequest, MailRulesLoad> = {
  channel: IpcChannel.MailListRules,
  request: accountRequestSchema,
  response: mailRulesLoadSchema,
};
