import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoSectionIdSchema } from './todo-section-id-schema';
import type { TodoSectionRequest } from './todo-section-request';

/**
 * Checks a {@link TodoSectionRequest}.
 */
export const todoSectionRequestSchema: ZodType<TodoSectionRequest> = z.strictObject({
  sectionId: todoSectionIdSchema,
});
