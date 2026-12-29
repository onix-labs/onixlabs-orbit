import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from '../notes/attachment-id-schema';
import type { TodoAttachmentRequest } from './todo-attachment-request';
import { todoIdSchema } from './todo-id-schema';

/**
 * Checks a {@link TodoAttachmentRequest}.
 */
export const todoAttachmentRequestSchema: ZodType<TodoAttachmentRequest> = z.strictObject({
  todoId: todoIdSchema,
  attachmentId: attachmentIdSchema,
});
