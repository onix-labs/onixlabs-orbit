import { providerIdPattern } from '../provider-id-pattern';
import type { MailRuleId } from './mail-rule-id';

/**
 * Checks that a value has the shape of a mail rule id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isMailRuleId(value: unknown): value is MailRuleId {
  return typeof value === 'string' && providerIdPattern.test(value);
}
