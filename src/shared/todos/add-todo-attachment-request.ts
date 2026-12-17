import type { TodoId } from './todo-id';

/**
 * A file dropped on a to-do, with the bytes the window read.
 */
export interface AddTodoAttachmentRequest {
  readonly todoId: TodoId;
  readonly fileName: string;
  readonly bytes: Uint8Array;
}
