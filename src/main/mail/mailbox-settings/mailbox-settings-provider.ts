import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';

/**
 * One account's out-of-office reply and rules, kept by its service (Outlook's mailbox settings,
 * Gmail's settings). Orbit keeps none of it: every read and change goes to the service.
 */
export abstract class MailboxSettingsProvider {
  /** Gmail's replies have a subject. */
  public abstract readonly hasAutoReplySubject: boolean;
  /** Outlook's replies can differ for people outside the organisation. */
  public abstract readonly hasExternalAutoReply: boolean;
  public abstract readonly ruleFeatures: MailRuleFeatures;
  /** The scope reading needs, when the account's mail scope doesn't cover it. */
  public abstract readonly readScope: string | undefined;
  /** The scope changing needs, when the account's mail scope doesn't cover it. */
  public abstract readonly changeScope: string | undefined;

  public abstract getAutoReply(): Promise<AutoReply>;
  public abstract saveAutoReply(autoReply: AutoReply): Promise<void>;
  public abstract listRules(): Promise<ReadonlyArray<MailRule>>;
  public abstract createRule(rule: MailRuleDraft): Promise<void>;
  public abstract updateRule(ruleId: MailRuleId, rule: MailRuleDraft): Promise<void>;
  public abstract deleteRule(ruleId: MailRuleId): Promise<void>;
  public abstract setRuleEnabled(ruleId: MailRuleId, isEnabled: boolean): Promise<void>;
}
