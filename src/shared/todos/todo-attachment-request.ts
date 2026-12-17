import type { AttachmentId } from '../notes/attachment-id';
import type { TodoId } from './todo-id';

/**
 * Names one file attached to one to-do.
 */
export interface TodoAttachmentRequest {
  readonly todoId: TodoId;
  readonly attachmentId: AttachmentId;
}
