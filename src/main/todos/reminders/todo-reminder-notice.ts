import type { TodoId } from '@shared/todos/todo-id';

/**
 * A reminder to show as a desktop notification.
 */
export interface TodoReminderNotice {
  readonly todoId: TodoId;
  readonly title: string;
  readonly body: string;
}
