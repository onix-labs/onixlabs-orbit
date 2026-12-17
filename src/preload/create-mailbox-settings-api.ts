import type { AccountRequest } from '@shared/accounts/account-request';
import { blockMailSenderContract } from '@shared/ipc/contracts/block-mail-sender-contract';
import { deleteMailRuleContract } from '@shared/ipc/contracts/delete-mail-rule-contract';
import { getMailAutoReplyContract } from '@shared/ipc/contracts/get-mail-auto-reply-contract';
import { listActiveMailAutoRepliesContract } from '@shared/ipc/contracts/list-active-mail-auto-replies-contract';
import { listMailRulesContract } from '@shared/ipc/contracts/list-mail-rules-contract';
import { saveMailAutoReplyContract } from '@shared/ipc/contracts/save-mail-auto-reply-contract';
import { saveMailRuleContract } from '@shared/ipc/contracts/save-mail-rule-contract';
import { setMailRuleEnabledContract } from '@shared/ipc/contracts/set-mail-rule-enabled-contract';
import type { MailboxSettingsApi } from '@shared/ipc/mailbox-settings-api';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import type { BlockSenderRequest } from '@shared/mail/mailbox-settings/block-sender-request';
import type { MailRuleRef } from '@shared/mail/mailbox-settings/mail-rule-ref';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import type { SaveAutoReplyRequest } from '@shared/mail/mailbox-settings/save-auto-reply-request';
import type { SaveMailRuleRequest } from '@shared/mail/mailbox-settings/save-mail-rule-request';
import type { SetMailRuleEnabledRequest } from '@shared/mail/mailbox-settings/set-mail-rule-enabled-request';

import { createInvoker } from './create-invoker';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the window's out-of-office, rules and blocking API over IPC.
 * @param port The renderer's IPC.
 * @returns Returns the API.
 */
export function createMailboxSettingsApi(port: IpcRendererPort): MailboxSettingsApi {
  const getAutoReply: Invoker<AccountRequest, AutoReplyLoad> = createInvoker(port, getMailAutoReplyContract);
  const saveAutoReply: Invoker<SaveAutoReplyRequest, MailboxSettingsResult> = createInvoker(
    port,
    saveMailAutoReplyContract,
  );
  const listActiveAutoReplies: Invoker<undefined, ReadonlyArray<ActiveAutoReply>> = createInvoker(
    port,
    listActiveMailAutoRepliesContract,
  );
  const listRules: Invoker<AccountRequest, MailRulesLoad> = createInvoker(port, listMailRulesContract);
  const saveRule: Invoker<SaveMailRuleRequest, MailboxSettingsResult> = createInvoker(port, saveMailRuleContract);
  const deleteRule: Invoker<MailRuleRef, MailboxSettingsResult> = createInvoker(port, deleteMailRuleContract);
  const setRuleEnabled: Invoker<SetMailRuleEnabledRequest, MailboxSettingsResult> = createInvoker(
    port,
    setMailRuleEnabledContract,
  );
  const blockSender: Invoker<BlockSenderRequest, MailboxSettingsResult> = createInvoker(port, blockMailSenderContract);
  return {
    getAutoReply: async (request: AccountRequest): Promise<AutoReplyLoad> => getAutoReply(request),
    saveAutoReply: async (request: SaveAutoReplyRequest): Promise<MailboxSettingsResult> => saveAutoReply(request),
    listActiveAutoReplies: async (): Promise<ReadonlyArray<ActiveAutoReply>> => listActiveAutoReplies(undefined),
    listRules: async (request: AccountRequest): Promise<MailRulesLoad> => listRules(request),
    saveRule: async (request: SaveMailRuleRequest): Promise<MailboxSettingsResult> => saveRule(request),
    deleteRule: async (request: MailRuleRef): Promise<MailboxSettingsResult> => deleteRule(request),
    setRuleEnabled: async (request: SetMailRuleEnabledRequest): Promise<MailboxSettingsResult> =>
      setRuleEnabled(request),
    blockSender: async (request: BlockSenderRequest): Promise<MailboxSettingsResult> => blockSender(request),
  };
}
