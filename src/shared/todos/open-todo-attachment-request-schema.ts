import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from '../notes/attachment-id-schema';
import type { OpenTodoAttachmentRequest } from './open-todo-attachment-request';
import { todoIdSchema } from './todo-id-schema';

/**
 * Checks an {@link OpenTodoAttachmentRequest}.
 */
export const openTodoAttachmentRequestSchema: ZodType<OpenTodoAttachmentRequest> = z.strictObject({
  todoId: todoIdSchema,
  attachmentId: attachmentIdSchema,
  isConfirmed: z.boolean(),
});
