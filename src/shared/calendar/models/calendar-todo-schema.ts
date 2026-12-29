import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarTodo } from './calendar-todo';
import { calendarTodoDueSchema } from './calendar-todo-due-schema';

/**
 * Checks a {@link CalendarTodo}.
 */
export const calendarTodoSchema: ZodType<CalendarTodo> = z.strictObject({
  id: z.string().min(1).max(200),
  title: z.string().max(1000),
  due: calendarTodoDueSchema,
});
