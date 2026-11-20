import { isTodoStepId } from './is-todo-step-id';
import type { TodoStepId } from './todo-step-id';

/**
 * Makes a new, random {@link TodoStepId}.
 * @returns Returns the id.
 */
export function createTodoStepId(): TodoStepId {
  const id: string = `step-${crypto.randomUUID()}`;
  if (!isTodoStepId(id)) {
    throw new Error('crypto.randomUUID returned something that is not a UUID.');
  }
  return id;
}
