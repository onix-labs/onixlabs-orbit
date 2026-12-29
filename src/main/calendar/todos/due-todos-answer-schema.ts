import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks what `todos.list-due-todos` answered with, keeping only what the calendar shows. The
 * to-dos part's other fields are dropped, so the calendar never depends on them.
 */
export const dueTodosAnswerSchema: ZodType<ReadonlyArray<CalendarTodo>> = z
  .array(
    z.object({
      id: z.string().min(1).max(200),
      title: z.string().max(1000),
      due: z.object({
        date: z.iso.date(),
        time: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .optional(),
        timeZone: z.string().min(1).max(64).optional(),
      }),
    }),
  )
  .max(500);
