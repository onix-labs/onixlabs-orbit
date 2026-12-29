import * as z from 'zod';
import type { ZodType } from 'zod';

import { isoDateSchema } from './iso-date-schema';
import { repeatRuleSchema } from './repeat-rule-schema';
import type { TodoDraft } from './todo-draft';
import { todoDueSchema } from './todo-due-schema';
import { TodoPriority } from './todo-priority';
import { todoSourceSchema } from './todo-source-schema';
import { todoStepDraftSchema } from './todo-step-draft-schema';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks a {@link TodoDraft}.
 */
export const todoDraftSchema: ZodType<TodoDraft> = z.strictObject({
  title: z.string().trim().min(1).max(1000),
  notes: z.string().max(100_000).optional(),
  due: todoDueSchema.optional(),
  startDate: isoDateSchema.optional(),
  reminderAt: z.union([z.iso.datetime({ offset: true }), z.null()]).optional(),
  repeat: repeatRuleSchema.optional(),
  priority: z.enum(TodoPriority).optional(),
  isFlagged: z.boolean().optional(),
  completedAt: z.iso.datetime({ offset: true }).optional(),
  tags: z.array(todoTagSchema).max(50).optional(),
  steps: z.array(todoStepDraftSchema).max(500).optional(),
  section: z.string().trim().min(1).max(200).optional(),
  source: todoSourceSchema.optional(),
});
