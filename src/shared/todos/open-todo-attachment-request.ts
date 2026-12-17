import type { AttachmentId } from '../notes/attachment-id';
import type { TodoId } from './todo-id';

/**
 * Opens a to-do's file in its default app; `isConfirmed` once the user has agreed to the risk the
 * first try named.
 */
export interface OpenTodoAttachmentRequest {
  readonly todoId: TodoId;
  readonly attachmentId: AttachmentId;
  readonly isConfirmed: boolean;
}
