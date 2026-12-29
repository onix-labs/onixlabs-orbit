import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphDateTime } from './graph-date-time';
import type { GraphTask } from './graph-task';

const dateTime: ZodType<GraphDateTime> = z.looseObject({
  dateTime: z.string().max(64),
  timeZone: z.string().max(128),
});

/**
 * Checks a task from Graph. Graph adds fields over time, so unknown ones are allowed.
 */
export const graphTaskSchema: ZodType<GraphTask> = z.looseObject({
  id: z.string().min(1).max(2048),
  title: z.string().max(10_000).optional(),
  body: z
    .looseObject({ content: z.string().max(1_000_000), contentType: z.string() })
    .nullable()
    .optional(),
  importance: z.string().optional(),
  status: z.string().optional(),
  dueDateTime: dateTime.nullable().optional(),
  reminderDateTime: dateTime.nullable().optional(),
  isReminderOn: z.boolean().optional(),
  completedDateTime: dateTime.nullable().optional(),
  recurrence: z
    .looseObject({
      pattern: z.looseObject({
        type: z.string(),
        interval: z.number(),
        daysOfWeek: z.array(z.string()).optional(),
        index: z.string().optional(),
      }),
      range: z.looseObject({ type: z.string(), endDate: z.string().optional() }).optional(),
    })
    .nullable()
    .optional(),
  categories: z.array(z.string().max(255)).optional(),
  lastModifiedDateTime: z.string().optional(),
  '@removed': z.unknown().optional(),
});
