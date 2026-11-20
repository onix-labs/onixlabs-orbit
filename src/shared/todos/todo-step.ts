import type { TodoStepId } from './todo-step-id';

/**
 * One step of a to-do's checklist.
 */
export interface TodoStep {
  readonly id: TodoStepId;
  readonly title: string;
  readonly isCompleted: boolean;
}
