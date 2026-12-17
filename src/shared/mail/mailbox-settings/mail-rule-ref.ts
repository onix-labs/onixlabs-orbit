import type { AccountId } from '../../accounts/account-id';
import type { MailRuleId } from './mail-rule-id';

/**
 * One rule of one account.
 */
export interface MailRuleRef {
  readonly accountId: AccountId;
  readonly ruleId: MailRuleId;
}
