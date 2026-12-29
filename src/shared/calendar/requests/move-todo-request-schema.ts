import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarTodoDueSchema } from '../models/calendar-todo-due-schema';
import type { MoveTodoRequest } from './move-todo-request';

/**
 * Checks a {@link MoveTodoRequest}.
 */
export const moveTodoRequestSchema: ZodType<MoveTodoRequest> = z.strictObject({
  todoId: z.string().min(1).max(200),
  due: calendarTodoDueSchema,
});
