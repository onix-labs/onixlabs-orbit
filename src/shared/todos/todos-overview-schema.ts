import * as z from 'zod';
import type { ZodType } from 'zod';

import { SmartListKind } from './smart-list-kind';
import { todoListSummarySchema } from './todo-list-summary-schema';
import { todoSectionSchema } from './todo-section-schema';
import type { TodosOverview } from './todos-overview';

/**
 * Checks a {@link TodosOverview}.
 */
export const todosOverviewSchema: ZodType<TodosOverview> = z.strictObject({
  lists: z.array(todoListSummarySchema),
  sections: z.array(todoSectionSchema),
  counts: z.record(z.enum(SmartListKind), z.int().min(0)),
  tags: z.array(z.string()),
});
