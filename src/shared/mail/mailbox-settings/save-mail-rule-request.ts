import type { AccountId } from '../../accounts/account-id';
import type { MailRuleDraft } from './mail-rule-draft';
import type { MailRuleId } from './mail-rule-id';

/**
 * Adds a rule to an account, or changes one.
 */
export interface SaveMailRuleRequest {
  readonly accountId: AccountId;
  /** The rule changed; none adds a new one. */
  readonly ruleId?: MailRuleId | undefined;
  readonly rule: MailRuleDraft;
}
