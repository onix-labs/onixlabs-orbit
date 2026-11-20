import { ActionEffect } from '@shared/actions/action-effect';
import { ActionPolicy } from '@shared/ai/action-policy';

/**
 * The rule an action has until the user picks one: looking runs on its own, anything else asks.
 * @param effect The action's effect.
 * @returns Returns the default rule.
 */
export function defaultActionPolicy(effect: ActionEffect): ActionPolicy {
  return effect === ActionEffect.Read ? ActionPolicy.Allow : ActionPolicy.Ask;
}
