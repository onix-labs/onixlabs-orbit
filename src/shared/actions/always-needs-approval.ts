import { ActionEffect } from './action-effect';

const approvalEffects: ReadonlySet<ActionEffect> = new Set<ActionEffect>([
  ActionEffect.Send,
  ActionEffect.Delete,
  ActionEffect.Book,
  ActionEffect.Pay,
  ActionEffect.Share,
]);

/**
 * Whether an action must always be approved by the user. Emails and web pages can carry hidden
 * instructions meant to trick an agent, so anything that sends, deletes, books, pays or shares is
 * never allowed to run on its own, whatever the user's rules say.
 * @param effect The action's effect.
 * @returns Returns `true` when the user must approve every run.
 */
export function alwaysNeedsApproval(effect: ActionEffect): boolean {
  return approvalEffects.has(effect);
}
