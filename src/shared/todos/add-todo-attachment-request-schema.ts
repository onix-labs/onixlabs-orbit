import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteLimits } from '../notes/note-limits';
import type { AddTodoAttachmentRequest } from './add-todo-attachment-request';
import { todoIdSchema } from './todo-id-schema';

/**
 * Checks an {@link AddTodoAttachmentRequest}: a name, and no more bytes than a note's attachment
 * may hold (one store keeps both). What the file really is, the main process finds out.
 */
export const addTodoAttachmentRequestSchema: ZodType<AddTodoAttachmentRequest> = z.strictObject({
  todoId: todoIdSchema,
  fileName: z.string().trim().min(1).max(255),
  bytes: z
    .instanceof(Uint8Array)
    .refine(
      (bytes: Uint8Array): boolean => bytes.byteLength > 0 && bytes.byteLength <= noteLimits.attachmentBytes,
      'The file is empty or too large.',
    ),
});
