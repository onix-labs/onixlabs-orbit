import type { Todo } from './todo';
import type { TodoDraft } from './todo-draft';
import type { TodoStep } from './todo-step';
import type { TodoStepDraft } from './todo-step-draft';

/**
 * The parts of a to-do that make a copy of it: everything but its id, list, place and times.
 * @param todo The to-do.
 * @returns Returns the draft.
 */
export function todoToDraft(todo: Todo): TodoDraft {
  return {
    title: todo.title,
    notes: todo.notes,
    due: todo.due,
    startDate: todo.startDate,
    reminderAt: todo.reminderAt,
    repeat: todo.repeat,
    priority: todo.priority,
    isFlagged: todo.isFlagged,
    completedAt: todo.completedAt,
    tags: todo.tags,
    steps: todo.steps.map((step: TodoStep): TodoStepDraft => ({ title: step.title, isCompleted: step.isCompleted })),
  };
}
