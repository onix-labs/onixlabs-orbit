import * as z from 'zod';
import type { ZodType } from 'zod';

import { isoDateSchema } from './iso-date-schema';
import { repeatRuleSchema } from './repeat-rule-schema';
import type { Todo } from './todo';
import { todoDueSchema } from './todo-due-schema';
import { todoIdSchema } from './todo-id-schema';
import { todoListIdSchema } from './todo-list-id-schema';
import { TodoPriority } from './todo-priority';
import { todoSectionIdSchema } from './todo-section-id-schema';
import { todoStepSchema } from './todo-step-schema';
import { todoSourceSchema } from './todo-source-schema';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks a {@link Todo}.
 */
export const todoSchema: ZodType<Todo> = z.strictObject({
  id: todoIdSchema,
  listId: todoListIdSchema,
  sectionId: todoSectionIdSchema.optional(),
  title: z.string().max(1000),
  notes: z.string().max(100_000),
  due: todoDueSchema.optional(),
  startDate: isoDateSchema.optional(),
  reminderAt: z.iso.datetime({ offset: true }).optional(),
  repeat: repeatRuleSchema.optional(),
  priority: z.enum(TodoPriority),
  isFlagged: z.boolean(),
  completedAt: z.iso.datetime({ offset: true }).optional(),
  isArchived: z.boolean(),
  order: z.number(),
  steps: z.array(todoStepSchema).max(500),
  tags: z.array(todoTagSchema).max(50),
  source: todoSourceSchema.optional(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
