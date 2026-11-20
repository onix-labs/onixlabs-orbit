import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { PartUnavailableError } from '../errors/part-unavailable-error';

/**
 * Runs another part's action on the user's behalf. Mail only reaches the calendar, to-dos and
 * notes this way, never through their code. The user's click in the reading pane is the approval,
 * so the AI's approval gate is not involved.
 * @param actions The registry.
 * @param name The action, such as `calendar.import-invitation`.
 * @param input Its input, which the action checks.
 * @returns Returns the action's answer, for the caller to check.
 */
export async function invokePartAction(actions: ActionRegistry, name: string, input: unknown): Promise<unknown> {
  const action: RegisteredAction | undefined = actions.get(name);
  if (action === undefined) {
    throw new PartUnavailableError(`${name} is not available.`);
  }
  return action.invoke(input);
}
