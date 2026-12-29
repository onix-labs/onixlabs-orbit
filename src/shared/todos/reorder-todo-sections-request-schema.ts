import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReorderTodoSectionsRequest } from './reorder-todo-sections-request';
import { todoSectionIdSchema } from './todo-section-id-schema';

/**
 * Checks a {@link ReorderTodoSectionsRequest}.
 */
export const reorderTodoSectionsRequestSchema: ZodType<ReorderTodoSectionsRequest> = z.strictObject({
  sectionIds: z.array(todoSectionIdSchema).max(1000),
});
