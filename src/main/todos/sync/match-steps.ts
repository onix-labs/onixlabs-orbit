import { createTodoStepId } from '@shared/todos/create-todo-step-id';
import type { TodoStep } from '@shared/todos/todo-step';

import type { RemoteTodoStep } from './remote-todo-step';

/**
 * Orbit's steps as a service now has them, in the service's order. A step that says the same as
 * one of Orbit's keeps that step's id, so it stays the same step on screen; the rest are new.
 * @param local Orbit's steps.
 * @param remote The service's steps.
 * @returns Returns the steps.
 */
export function matchSteps(local: ReadonlyArray<TodoStep>, remote: ReadonlyArray<RemoteTodoStep>): Array<TodoStep> {
  const unused: Array<TodoStep> = [...local];
  return remote.map((step: RemoteTodoStep): TodoStep => {
    const index: number = unused.findIndex((candidate: TodoStep): boolean => candidate.title === step.title);
    const [match]: Array<TodoStep> = index === -1 ? [] : unused.splice(index, 1);
    return { id: match?.id ?? createTodoStepId(), title: step.title, isCompleted: step.isCompleted };
  });
}
