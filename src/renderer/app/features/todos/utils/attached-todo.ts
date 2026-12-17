import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { Todo } from '@shared/todos/todo';

/**
 * The to-do open in the detail pane, as the assistant's "Ask" button attaches it to a question. The
 * main process reads the to-do itself, so its id is enough.
 * @param todo The open to-do, if any.
 * @returns Returns the item to attach, or `undefined` when no to-do is open.
 */
export function attachedTodo(todo: Todo | undefined): AttachedItem | undefined {
  return todo === undefined
    ? undefined
    : { kind: AttachmentKind.Todo, id: todo.id, accountId: undefined, title: todo.title || 'Untitled' };
}
