import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarTodoRequest } from './calendar-todo-request';

/**
 * Checks a {@link CalendarTodoRequest}.
 */
export const calendarTodoRequestSchema: ZodType<CalendarTodoRequest> = z.strictObject({
  todoId: z.string().min(1).max(200),
});
