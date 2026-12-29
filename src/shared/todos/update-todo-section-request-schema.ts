import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoSectionIdSchema } from './todo-section-id-schema';
import type { UpdateTodoSectionRequest } from './update-todo-section-request';

/**
 * Checks an {@link UpdateTodoSectionRequest}.
 */
export const updateTodoSectionRequestSchema: ZodType<UpdateTodoSectionRequest> = z.strictObject({
  sectionId: todoSectionIdSchema,
  name: z.string().trim().min(1).max(200).optional(),
  isFolded: z.boolean().optional(),
});
