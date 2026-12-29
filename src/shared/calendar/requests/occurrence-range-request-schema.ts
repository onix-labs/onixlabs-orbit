import * as z from 'zod';
import type { ZodType } from 'zod';

import type { OccurrenceRangeRequest } from './occurrence-range-request';

const maximumSpan: number = 400 * 86_400_000;

/**
 * Checks an {@link OccurrenceRangeRequest}: a real range of at most about a year.
 */
export const occurrenceRangeRequestSchema: ZodType<OccurrenceRangeRequest> = z
  .strictObject({ start: z.iso.datetime({ offset: true }), end: z.iso.datetime({ offset: true }) })
  .refine(
    (request: OccurrenceRangeRequest): boolean =>
      Date.parse(request.end) > Date.parse(request.start) &&
      Date.parse(request.end) - Date.parse(request.start) <= maximumSpan,
    { message: 'The range must end after it starts, and span at most a year.' },
  );
