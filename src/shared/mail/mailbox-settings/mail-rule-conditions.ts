/**
 * What a rule matches. Every condition set must hold.
 */
export interface MailRuleConditions {
  /** Senders: one address, or several separated by commas. */
  readonly from?: string | undefined;
  /** Recipients: one address, or several separated by commas. */
  readonly to?: string | undefined;
  readonly subjectContains?: string | undefined;
  readonly hasAttachment: boolean;
}
