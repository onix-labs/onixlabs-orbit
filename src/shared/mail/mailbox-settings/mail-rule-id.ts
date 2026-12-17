import type { MailRuleIdBrand } from './mail-rule-id-brand';

/**
 * Identifies one of an account's rules (an Outlook rule, a Gmail filter), as the service names it.
 */
export type MailRuleId = string & MailRuleIdBrand;
