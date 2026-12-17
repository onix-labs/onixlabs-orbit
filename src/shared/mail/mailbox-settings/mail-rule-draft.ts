import type { MailRuleActions } from './mail-rule-actions';
import type { MailRuleConditions } from './mail-rule-conditions';

/**
 * A rule as the user writes it.
 */
export interface MailRuleDraft {
  /** Outlook only; Gmail filters have no name. */
  readonly name: string;
  /** Outlook only; Gmail filters are always on. */
  readonly isEnabled: boolean;
  readonly conditions: MailRuleConditions;
  readonly actions: MailRuleActions;
}
