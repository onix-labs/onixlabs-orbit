import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';

/**
 * Brands a literal as a mail rule id in a test.
 * @param value The literal.
 * @returns Returns the id.
 */
export function asRuleId(value: string): MailRuleId {
  if (!isMailRuleId(value)) {
    throw new Error(`${value} is not a rule id.`);
  }
  return value;
}
