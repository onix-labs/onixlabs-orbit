import type { AccountRequest } from '@shared/accounts/account-request';
import { blockMailSenderContract } from '@shared/ipc/contracts/block-mail-sender-contract';
import { deleteMailRuleContract } from '@shared/ipc/contracts/delete-mail-rule-contract';
import { getMailAutoReplyContract } from '@shared/ipc/contracts/get-mail-auto-reply-contract';
import { listActiveMailAutoRepliesContract } from '@shared/ipc/contracts/list-active-mail-auto-replies-contract';
import { listMailRulesContract } from '@shared/ipc/contracts/list-mail-rules-contract';
import { saveMailAutoReplyContract } from '@shared/ipc/contracts/save-mail-auto-reply-contract';
import { saveMailRuleContract } from '@shared/ipc/contracts/save-mail-rule-contract';
import { setMailRuleEnabledContract } from '@shared/ipc/contracts/set-mail-rule-enabled-contract';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import type { BlockSenderRequest } from '@shared/mail/mailbox-settings/block-sender-request';
import type { MailRuleRef } from '@shared/mail/mailbox-settings/mail-rule-ref';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import type { SaveAutoReplyRequest } from '@shared/mail/mailbox-settings/save-auto-reply-request';
import type { SaveMailRuleRequest } from '@shared/mail/mailbox-settings/save-mail-rule-request';
import type { SetMailRuleEnabledRequest } from '@shared/mail/mailbox-settings/set-mail-rule-enabled-request';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailboxSettingsService } from './mailbox-settings-service';

/**
 * Answers the window's requests about out-of-office replies, rules and blocked senders. Each is
 * a button the user pressed; no agent action reaches these.
 */
export class MailboxSettingsHandlers {
  public constructor(private readonly settings: MailboxSettingsService) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getMailAutoReplyContract, async (request: AccountRequest): Promise<AutoReplyLoad> =>
      this.settings.getAutoReply(request.accountId),
    );
    registry.handle(saveMailAutoReplyContract, async (request: SaveAutoReplyRequest): Promise<MailboxSettingsResult> =>
      this.settings.saveAutoReply(request),
    );
    registry.handle(listActiveMailAutoRepliesContract, async (): Promise<ReadonlyArray<ActiveAutoReply>> =>
      this.settings.listActiveAutoReplies(),
    );
    registry.handle(listMailRulesContract, async (request: AccountRequest): Promise<MailRulesLoad> =>
      this.settings.listRules(request.accountId),
    );
    registry.handle(saveMailRuleContract, async (request: SaveMailRuleRequest): Promise<MailboxSettingsResult> =>
      this.settings.saveRule(request),
    );
    registry.handle(deleteMailRuleContract, async (request: MailRuleRef): Promise<MailboxSettingsResult> =>
      this.settings.deleteRule(request),
    );
    registry.handle(
      setMailRuleEnabledContract,
      async (request: SetMailRuleEnabledRequest): Promise<MailboxSettingsResult> =>
        this.settings.setRuleEnabled(request),
    );
    registry.handle(blockMailSenderContract, async (request: BlockSenderRequest): Promise<MailboxSettingsResult> =>
      this.settings.blockSender(request),
    );
  }
}
