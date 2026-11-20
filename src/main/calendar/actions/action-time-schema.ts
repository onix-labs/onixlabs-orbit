import { eventTimeSchema } from '@shared/calendar/models/event-time-schema';
import type { ZodType } from 'zod';

/**
 * A time an agent gives: an ISO instant with its offset, or `YYYY-MM-DD` for all-day events.
 */
export const actionTimeSchema: ZodType<string> = eventTimeSchema.describe(
  'An ISO 8601 date-time with offset (2026-11-24T14:00:00Z), or YYYY-MM-DD for an all-day event.',
);
