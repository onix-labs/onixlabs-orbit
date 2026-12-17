import type { MailRuleRef } from './mail-rule-ref';

/**
 * Turns an Outlook rule on or off.
 */
export interface SetMailRuleEnabledRequest extends MailRuleRef {
  readonly isEnabled: boolean;
}
