import type { MailRuleDraft } from './mail-rule-draft';
import type { MailRuleId } from './mail-rule-id';

/**
 * One of an account's rules, as its service keeps it.
 */
export interface MailRule extends MailRuleDraft {
  readonly id: MailRuleId;
  /**
   * False when the rule uses conditions or actions Orbit doesn't edit: it is shown, can be turned
   * on or off (Outlook) and deleted, but is changed in Outlook or Gmail.
   */
  readonly isEditable: boolean;
  /** The rule in words, including what Orbit can't edit. */
  readonly summary: string;
}
