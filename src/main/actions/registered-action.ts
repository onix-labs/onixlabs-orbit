import type { ActionSummary } from '@shared/actions/action-summary';

/**
 * An action in the registry, with its input check built in. Approval is not checked here: the AI
 * engine decides whether an agent may invoke it.
 */
export interface RegisteredAction {
  readonly summary: ActionSummary;
  invoke(input: unknown): Promise<unknown>;
}
