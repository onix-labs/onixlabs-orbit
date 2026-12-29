import * as z from 'zod';
import type { ZodType } from 'zod';

import { isoDateSchema } from './iso-date-schema';
import { repeatRuleSchema } from './repeat-rule-schema';
import type { TodoChanges } from './todo-changes';
import { todoDueSchema } from './todo-due-schema';
import { todoListIdSchema } from './todo-list-id-schema';
import { TodoPriority } from './todo-priority';
import { todoSectionIdSchema } from './todo-section-id-schema';
import { todoStepChangeSchema } from './todo-step-change-schema';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks {@link TodoChanges}.
 */
export const todoChangesSchema: ZodType<TodoChanges> = z.strictObject({
  title: z.string().trim().min(1).max(1000).optional(),
  notes: z.string().max(100_000).optional(),
  due: todoDueSchema.nullable().optional(),
  startDate: isoDateSchema.nullable().optional(),
  reminderAt: z.iso.datetime({ offset: true }).nullable().optional(),
  repeat: repeatRuleSchema.nullable().optional(),
  priority: z.enum(TodoPriority).optional(),
  isFlagged: z.boolean().optional(),
  listId: todoListIdSchema.optional(),
  sectionId: todoSectionIdSchema.nullable().optional(),
  tags: z.array(todoTagSchema).max(50).optional(),
  steps: z.array(todoStepChangeSchema).max(500).optional(),
});
