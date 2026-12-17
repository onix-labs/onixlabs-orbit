/**
 * What a service's rules can do, so the rule window offers only that.
 */
export interface MailRuleFeatures {
  /** Outlook rules have names, can be turned off, and can stop later rules. */
  readonly hasNames: boolean;
  readonly canDisable: boolean;
  readonly canStopProcessing: boolean;
  /** Gmail filters can star mail, and label it while leaving it in the inbox. */
  readonly canFlag: boolean;
  readonly canLabel: boolean;
}
