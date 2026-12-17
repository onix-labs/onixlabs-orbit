import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';

import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailboxSettingsProvider } from './mailbox-settings-provider';

/**
 * The pretend inbox's out-of-office reply and rules, kept in memory while Orbit runs, so they can
 * be tried (and tested end to end) without a real account. It behaves like Outlook.
 */
export class PretendMailboxSettingsProvider extends MailboxSettingsProvider {
  public readonly hasAutoReplySubject: boolean = false;
  public readonly hasExternalAutoReply: boolean = true;
  public readonly ruleFeatures: MailRuleFeatures = {
    hasNames: true,
    canDisable: true,
    canStopProcessing: true,
    canFlag: true,
    canLabel: false,
  };
  public readonly readScope: string | undefined = undefined;
  public readonly changeScope: string | undefined = undefined;
  private autoReply: AutoReply = { state: AutoReplyState.Off, message: '', audience: AutoReplyAudience.Everyone };
  private rules: ReadonlyArray<MailRule> = [];
  private nextId: number = 1;

  public async getAutoReply(): Promise<AutoReply> {
    return Promise.resolve(this.autoReply);
  }

  public async saveAutoReply(autoReply: AutoReply): Promise<void> {
    this.autoReply = autoReply;
    await Promise.resolve();
  }

  public async listRules(): Promise<ReadonlyArray<MailRule>> {
    return Promise.resolve(this.rules);
  }

  public async createRule(rule: MailRuleDraft): Promise<void> {
    const id: string = `pretend-rule-${String(this.nextId++)}`;
    if (isMailRuleId(id)) {
      this.rules = [...this.rules, { ...rule, id, isEditable: true, summary: '' }];
    }
    await Promise.resolve();
  }

  public async updateRule(ruleId: MailRuleId, rule: MailRuleDraft): Promise<void> {
    this.find(ruleId);
    this.rules = this.rules.map((each: MailRule): MailRule =>
      each.id === ruleId ? { ...rule, id: ruleId, isEditable: true, summary: '' } : each,
    );
    await Promise.resolve();
  }

  public async deleteRule(ruleId: MailRuleId): Promise<void> {
    this.find(ruleId);
    this.rules = this.rules.filter((each: MailRule): boolean => each.id !== ruleId);
    await Promise.resolve();
  }

  public async setRuleEnabled(ruleId: MailRuleId, isEnabled: boolean): Promise<void> {
    this.find(ruleId);
    this.rules = this.rules.map((each: MailRule): MailRule => (each.id === ruleId ? { ...each, isEnabled } : each));
    await Promise.resolve();
  }

  private find(ruleId: MailRuleId): MailRule {
    const rule: MailRule | undefined = this.rules.find((each: MailRule): boolean => each.id === ruleId);
    if (rule === undefined) {
      throw new MailNotFoundError('The pretend inbox has no such rule.');
    }
    return rule;
  }
}
