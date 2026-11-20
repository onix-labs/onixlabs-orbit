import type { ActionEffect } from '@shared/actions/action-effect';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { ActionPolicy } from '@shared/ai/action-policy';

import { defaultActionPolicy } from './default-action-policy';

/**
 * The rule that applies to an action. Actions that send, delete, book, pay or share can be denied
 * but never allowed, whatever is stored: a stored "allow" for one of them is read as "ask".
 * @param effect The action's effect.
 * @param stored The user's rule, if any.
 * @returns Returns the rule to apply.
 */
export function effectiveActionPolicy(effect: ActionEffect, stored: ActionPolicy | undefined): ActionPolicy {
  if (alwaysNeedsApproval(effect)) {
    return stored === ActionPolicy.Deny ? ActionPolicy.Deny : ActionPolicy.Ask;
  }
  return stored ?? defaultActionPolicy(effect);
}
