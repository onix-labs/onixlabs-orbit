import type { AccountId } from '@shared/accounts/account-id';
import type { AccountRequest } from '@shared/accounts/account-request';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailboxSettingsApi } from '@shared/ipc/mailbox-settings-api';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import type { BlockSenderRequest } from '@shared/mail/mailbox-settings/block-sender-request';
import { isAutoReplyActive } from '@shared/mail/mailbox-settings/is-auto-reply-active';
import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleRef } from '@shared/mail/mailbox-settings/mail-rule-ref';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { MailboxSettingsStatus } from '@shared/mail/mailbox-settings/mailbox-settings-status';
import type { SaveAutoReplyRequest } from '@shared/mail/mailbox-settings/save-auto-reply-request';
import type { SaveMailRuleRequest } from '@shared/mail/mailbox-settings/save-mail-rule-request';
import type { SetMailRuleEnabledRequest } from '@shared/mail/mailbox-settings/set-mail-rule-enabled-request';

const outlookLike: MailRuleFeatures = {
  hasNames: true,
  canDisable: true,
  canStopProcessing: true,
  canFlag: true,
  canLabel: false,
};

/**
 * Out-of-office replies and rules in memory, for {@link PreviewMail}: every account behaves like
 * the pretend inbox, unless a test says it lacks the permission.
 */
export class PreviewMailboxSettings implements MailboxSettingsApi {
  /** Accounts that answer as if they signed in before Orbit asked for the permission. */
  public readonly withoutPermission: Set<AccountId> = new Set<AccountId>();
  /** The senders blocked, as `<account>:<address>`. */
  public readonly blocked: Array<string> = [];
  private readonly replies: Map<AccountId, AutoReply> = new Map<AccountId, AutoReply>();
  private readonly rules: Map<AccountId, ReadonlyArray<MailRule>> = new Map<AccountId, ReadonlyArray<MailRule>>();
  private nextId: number = 1;

  public async getAutoReply(request: AccountRequest): Promise<AutoReplyLoad> {
    const needsPermission: boolean = this.withoutPermission.has(request.accountId);
    return Promise.resolve({
      status: needsPermission ? MailboxSettingsStatus.NeedsPermission : MailboxSettingsStatus.Ready,
      autoReply: needsPermission ? undefined : this.replyOf(request.accountId),
      hasSubject: false,
      hasExternalMessage: true,
      needsPermissionToChange: needsPermission,
    });
  }

  public async saveAutoReply(request: SaveAutoReplyRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, (): void => {
      this.replies.set(request.accountId, request.autoReply);
    });
  }

  public async listActiveAutoReplies(): Promise<ReadonlyArray<ActiveAutoReply>> {
    const active: Array<ActiveAutoReply> = [];
    for (const [accountId, reply] of this.replies) {
      if (isAutoReplyActive(reply, Date.now())) {
        active.push({
          accountId,
          email: accountId === pretendAccount.id ? pretendAccount.email : accountId,
          endsAt: reply.endsAt,
        });
      }
    }
    return Promise.resolve(active);
  }

  public async listRules(request: AccountRequest): Promise<MailRulesLoad> {
    const needsPermission: boolean = this.withoutPermission.has(request.accountId);
    return Promise.resolve({
      status: needsPermission ? MailboxSettingsStatus.NeedsPermission : MailboxSettingsStatus.Ready,
      rules: needsPermission ? [] : (this.rules.get(request.accountId) ?? []),
      features: outlookLike,
      needsPermissionToChange: needsPermission,
    });
  }

  public async saveRule(request: SaveMailRuleRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, (): void => {
      const rules: ReadonlyArray<MailRule> = this.rules.get(request.accountId) ?? [];
      const ruleId: string = request.ruleId ?? `preview-rule-${String(this.nextId++)}`;
      if (!isMailRuleId(ruleId)) {
        return;
      }
      const saved: MailRule = { ...request.rule, id: ruleId, isEditable: true, summary: '' };
      this.rules.set(
        request.accountId,
        request.ruleId === undefined
          ? [...rules, saved]
          : rules.map((rule: MailRule): MailRule => (rule.id === ruleId ? saved : rule)),
      );
    });
  }

  public async deleteRule(request: MailRuleRef): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, (): void => {
      this.rules.set(
        request.accountId,
        (this.rules.get(request.accountId) ?? []).filter((rule: MailRule): boolean => rule.id !== request.ruleId),
      );
    });
  }

  public async setRuleEnabled(request: SetMailRuleEnabledRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, (): void => {
      this.rules.set(
        request.accountId,
        (this.rules.get(request.accountId) ?? []).map((rule: MailRule): MailRule =>
          rule.id === request.ruleId ? { ...rule, isEnabled: request.isEnabled } : rule,
        ),
      );
    });
  }

  public async blockSender(request: BlockSenderRequest): Promise<MailboxSettingsResult> {
    return this.change(request.accountId, (): void => {
      this.blocked.push(`${request.accountId}:${request.address}`);
    });
  }

  /**
   * Puts rules in place, as if the service had them; for tests.
   * @param accountId The account.
   * @param rules The rules.
   */
  public seedRules(accountId: AccountId, rules: ReadonlyArray<MailRule>): void {
    this.rules.set(accountId, rules);
  }

  private replyOf(accountId: AccountId): AutoReply {
    return (
      this.replies.get(accountId) ?? { state: AutoReplyState.Off, message: '', audience: AutoReplyAudience.Everyone }
    );
  }

  private async change(accountId: AccountId, apply: () => void): Promise<MailboxSettingsResult> {
    if (this.withoutPermission.has(accountId)) {
      return Promise.resolve({ outcome: MailboxSettingsOutcome.NeedsPermission });
    }
    apply();
    return Promise.resolve({ outcome: MailboxSettingsOutcome.Saved });
  }
}
