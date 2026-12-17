import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';

function isSet(text: string | undefined): boolean {
  return text !== undefined && text.trim() !== '';
}

/**
 * Why a rule can't be saved as it is, in words for the user. A rule must match something, so a
 * slip can never bin or forward every message that arrives.
 * @param rule The rule.
 * @param features What the account's service's rules can do.
 * @returns Returns the reason, or `undefined` when it can be saved.
 */
export function checkMailRule(rule: MailRuleDraft, features: MailRuleFeatures): string | undefined {
  const { conditions, actions } = rule;
  if (
    !isSet(conditions.from) &&
    !isSet(conditions.to) &&
    !isSet(conditions.subjectContains) &&
    !conditions.hasAttachment
  ) {
    return 'Choose what the rule matches: a sender, a recipient, words in the subject, or attachments.';
  }
  const doesSomething: boolean =
    actions.moveToFolderId !== undefined ||
    actions.labelId !== undefined ||
    actions.markRead ||
    actions.flag ||
    actions.delete ||
    isSet(actions.forwardTo);
  if (!doesSomething) {
    return 'Choose what the rule does.';
  }
  if (actions.delete && (actions.moveToFolderId !== undefined || actions.labelId !== undefined)) {
    return 'A rule either moves mail or deletes it, not both.';
  }
  if ((actions.flag && !features.canFlag) || (actions.labelId !== undefined && !features.canLabel)) {
    return 'This account’s rules can’t do that.';
  }
  if (features.hasNames && rule.name.trim() === '') {
    return 'Give the rule a name.';
  }
  return undefined;
}
