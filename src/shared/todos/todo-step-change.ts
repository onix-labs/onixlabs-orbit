import type { TodoStepId } from './todo-step-id';

/**
 * A step in a to-do's new list of steps: an existing one by id, or a new one without.
 */
export interface TodoStepChange {
  readonly id?: TodoStepId | undefined;
  readonly title: string;
  readonly isCompleted: boolean;
}
