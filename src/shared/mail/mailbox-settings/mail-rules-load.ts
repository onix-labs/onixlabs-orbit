import type { MailRule } from './mail-rule';
import type { MailRuleFeatures } from './mail-rule-features';
import type { MailboxSettingsStatus } from './mailbox-settings-status';

/**
 * An account's rules, or why they could not be read, with what its service's rules can do.
 */
export interface MailRulesLoad {
  readonly status: MailboxSettingsStatus;
  readonly rules: ReadonlyArray<MailRule>;
  readonly features: MailRuleFeatures;
  /** Changing rules needs a permission the account hasn't granted, though reading them works. */
  readonly needsPermissionToChange: boolean;
}
