import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import type { BlockSenderRequest } from '@shared/mail/mailbox-settings/block-sender-request';
import { checkAutoReply } from '@shared/mail/mailbox-settings/check-auto-reply';
import { checkMailRule } from '@shared/mail/mailbox-settings/check-mail-rule';
import { isAutoReplyActive } from '@shared/mail/mailbox-settings/is-auto-reply-active';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleRef } from '@shared/mail/mailbox-settings/mail-rule-ref';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { MailboxSettingsStatus } from '@shared/mail/mailbox-settings/mailbox-settings-status';
import type { SaveAutoReplyRequest } from '@shared/mail/mailbox-settings/save-auto-reply-request';
import type { SaveMailRuleRequest } from '@shared/mail/mailbox-settings/save-mail-rule-request';
import type { SetMailRuleEnabledRequest } from '@shared/mail/mailbox-settings/set-mail-rule-enabled-request';

import type { AccountDirectory } from '../../accounts/account-directory';
import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import type { AppLogger } from '../../logging/app-logger';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailboxPermissionMissingError } from '../errors/mailbox-permission-missing-error';
import type { MailboxSettingsChange } from './mailbox-settings-change';
import type { MailboxSettingsFactory } from './mailbox-settings-factory';
import type { MailboxSettingsProvider } from './mailbox-settings-provider';
import { MailRuleInvalidError } from './mail-rule-invalid-error';
import type { RememberedAutoReply } from './remembered-auto-reply';

/** Mail's banner reads each account's reply again after this long. */
const bannerFreshMilliseconds: number = 10 * 60_000;
const noRuleFeatures: MailRuleFeatures = {
  hasNames: false,
  canDisable: false,
  canStopProcessing: false,
  canFlag: false,
  canLabel: false,
};

/**
 * Reads and changes an account's out-of-office reply and rules at its service, saying plainly
 * when the account lacks the permission (it signed in before Orbit asked for it) rather than
 * failing; mail itself never depends on any of this.
 */
export class MailboxSettingsService {
  private readonly remembered: Map<AccountId, RememberedAutoReply> = new Map<AccountId, RememberedAutoReply>();

  public constructor(
    private readonly directory: AccountDirectory,
    private readonly factory: MailboxSettingsFactory,
    private readonly logger: AppLogger,
    private readonly now: () => number,
  ) {}

  public async getAutoReply(accountId: AccountId): Promise<AutoReplyLoad> {
    const provider: MailboxSettingsProvider | undefined = await this.providerFor(accountId);
    if (provider === undefined) {
      return {
        status: MailboxSettingsStatus.Unsupported,
        hasSubject: false,
        hasExternalMessage: false,
        needsPermissionToChange: false,
      };
    }
    const shape: AutoReplyLoad = {
      status: MailboxSettingsStatus.Ready,
      hasSubject: provider.hasAutoReplySubject,
      hasExternalMessage: provider.hasExternalAutoReply,
      needsPermissionToChange: !(await this.hasScope(accountId, provider.changeScope)),
    };
    if (!(await this.hasScope(accountId, provider.readScope))) {
      return { ...shape, status: MailboxSettingsStatus.NeedsPermission };
    }
    try {
      const autoReply: AutoReply = await provider.getAutoReply();
      this.remembered.set(accountId, { autoReply, readAt: this.now() });
      return { ...shape, autoReply };
    } catch (error: unknown) {
      return { ...shape, status: this.statusFor(error, 'Reading the out-of-office reply failed.') };
    }
  }

  public async saveAutoReply(request: SaveAutoReplyRequest): Promise<MailboxSettingsResult> {
    const problem: string | undefined = checkAutoReply(request.autoReply);
    if (problem !== undefined) {
      return { outcome: MailboxSettingsOutcome.Refused, message: problem };
    }
    const result: MailboxSettingsResult = await this.change(
      request.accountId,
      async (provider: MailboxSettingsProvider): Promise<void> => provider.saveAutoReply(request.autoReply),
    );
    if (result.outcome === MailboxSettingsOutcome.Saved) {
      this.remembered.set(request.accountId, { autoReply: request.autoReply, readAt: this.now() });
    }
    return result;
  }

  /**
   * The accounts whose reply is answering mail now. Each is read at most every ten minutes, and
   * an account that can't be read is left out, never shown as an error.
   * @returns Returns them.
   */
  public async listActiveAutoReplies(): Promise<ReadonlyArray<ActiveAutoReply>> {
    const accounts: ReadonlyArray<Account> = await this.directory.list(AccountCapability.Mail);
    const found: ReadonlyArray<ActiveAutoReply | undefined> = await Promise.all(
      accounts.map(async (account: Account): Promise<ActiveAutoReply | undefined> => {
        const autoReply: AutoReply | undefined = await this.freshAutoReply(account);
        return autoReply !== undefined && isAutoReplyActive(autoReply, this.now())
          ? { accountId: account.id, email: account.email, endsAt: autoReply.endsAt }
          : undefined;
      }),
    );
    return found.filter((each: ActiveAutoReply | undefined): each is ActiveAutoReply => each !== undefined);
  }

  public async listRules(accountId: AccountId): Promise<MailRulesLoad> {
    const provider: MailboxSettingsProvider | undefined = await this.providerFor(accountId);
    if (provider === undefined) {
      return {
        status: MailboxSettingsStatus.Unsupported,
        rules: [],
        features: noRuleFeatures,
        needsPermissionToChange: false,
      };
    }
    const shape: MailRulesLoad = {
      status: MailboxSettingsStatus.Ready,
      rules: [],
      features: provider.ruleFeatures,
      needsPermissionToChange: !(await this.hasScope(accountId, provider.changeScope)),
    };
    if (!(await this.hasScope(accountId, provider.readScope))) {
      return { ...shape, status: MailboxSettingsStatus.NeedsPermission };
    }
    try {
      const rules: ReadonlyArray<MailRule> = await provider.listRules();
      return { ...shape, rules };
    } catch (error: unknown) {
      return { ...shape, status: this.statusFor(error, 'Reading the rules failed.') };
    }
  }

  public async saveRule(request: SaveMailRuleRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, async (provider: MailboxSettingsProvider): Promise<void> => {
      this.check(request.rule, provider.ruleFeatures);
      await (request.ruleId === undefined
        ? provider.createRule(request.rule)
        : provider.updateRule(request.ruleId, request.rule));
    });
  }

  public async deleteRule(request: MailRuleRef): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, async (provider: MailboxSettingsProvider): Promise<void> =>
      provider.deleteRule(request.ruleId),
    );
  }

  public async setRuleEnabled(request: SetMailRuleEnabledRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, async (provider: MailboxSettingsProvider): Promise<void> =>
      provider.setRuleEnabled(request.ruleId, request.isEnabled),
    );
  }

  /**
   * Blocks a sender with the service's own rules: an Outlook rule that deletes their mail, or a
   * Gmail filter that bins it. It is listed with the other rules, so it can be removed there.
   * @param request The account and the sender.
   * @returns Returns how it went.
   */
  public async blockSender(request: BlockSenderRequest): Promise<MailboxSettingsResult> {
    const rule: MailRuleDraft = {
      name: `Block ${request.address}`,
      isEnabled: true,
      conditions: { from: request.address, hasAttachment: false },
      actions: { markRead: true, flag: false, delete: true, stopProcessing: true },
    };
    return this.change(request.accountId, async (provider: MailboxSettingsProvider): Promise<void> =>
      provider.createRule({
        ...rule,
        actions: { ...rule.actions, stopProcessing: provider.ruleFeatures.canStopProcessing },
      }),
    );
  }

  private check(rule: MailRuleDraft, features: MailRuleFeatures): void {
    const problem: string | undefined = checkMailRule(rule, features);
    if (problem !== undefined) {
      throw new MailRuleInvalidError(problem);
    }
  }

  private async change(accountId: AccountId, action: MailboxSettingsChange): Promise<MailboxSettingsResult> {
    const provider: MailboxSettingsProvider | undefined = await this.providerFor(accountId);
    if (provider === undefined) {
      return { outcome: MailboxSettingsOutcome.Refused, message: 'Orbit can’t change this for this account.' };
    }
    if (!(await this.hasScope(accountId, provider.changeScope))) {
      return { outcome: MailboxSettingsOutcome.NeedsPermission };
    }
    try {
      await action(provider);
      return { outcome: MailboxSettingsOutcome.Saved };
    } catch (error: unknown) {
      if (error instanceof MailRuleInvalidError) {
        return { outcome: MailboxSettingsOutcome.Refused, message: error.message.slice(0, 500) };
      }
      if (error instanceof MailNotFoundError) {
        return {
          outcome: MailboxSettingsOutcome.Refused,
          message: 'It was already gone. The list shows what is there now.',
        };
      }
      if (error instanceof AccountSignInRequiredError) {
        return {
          outcome: MailboxSettingsOutcome.Refused,
          message: 'Sign in to the account again in Settings › Accounts.',
        };
      }
      if (error instanceof MailboxPermissionMissingError) {
        return { outcome: MailboxSettingsOutcome.NeedsPermission };
      }
      this.logger.warn('mail', 'Changing an account’s mailbox settings failed.', error);
      return { outcome: MailboxSettingsOutcome.Failed };
    }
  }

  private async freshAutoReply(account: Account): Promise<AutoReply | undefined> {
    const known: RememberedAutoReply | undefined = this.remembered.get(account.id);
    if (known !== undefined && this.now() - known.readAt < bannerFreshMilliseconds) {
      return known.autoReply;
    }
    const provider: MailboxSettingsProvider | undefined = this.factory.create(account);
    if (provider === undefined || !(await this.hasScope(account.id, provider.readScope))) {
      return undefined;
    }
    try {
      const autoReply: AutoReply = await provider.getAutoReply();
      this.remembered.set(account.id, { autoReply, readAt: this.now() });
      return autoReply;
    } catch (error: unknown) {
      this.logger.info(
        'mail',
        `Mail’s out-of-office banner left out an account (${error instanceof Error ? error.name : 'unknown error'}).`,
      );
      return undefined;
    }
  }

  private async providerFor(accountId: AccountId): Promise<MailboxSettingsProvider | undefined> {
    const account: Account | undefined = await this.directory.get(accountId);
    return account === undefined ? undefined : this.factory.create(account);
  }

  private async hasScope(accountId: AccountId, scope: string | undefined): Promise<boolean> {
    if (scope === undefined) {
      return true;
    }
    return this.directory.hasGrantedScope(accountId, scope);
  }

  private statusFor(error: unknown, message: string): MailboxSettingsStatus {
    if (error instanceof MailboxPermissionMissingError) {
      return MailboxSettingsStatus.NeedsPermission;
    }
    this.logger.warn('mail', message, error);
    return MailboxSettingsStatus.Failed;
  }
}
