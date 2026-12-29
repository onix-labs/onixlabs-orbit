import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DueTodosRequest } from './due-todos-request';

const maximumSpan: number = 400 * 86_400_000;

/**
 * Checks a {@link DueTodosRequest}: real days, in order, at most about a year apart.
 */
export const dueTodosRequestSchema: ZodType<DueTodosRequest> = z
  .strictObject({ from: z.iso.date(), to: z.iso.date() })
  .refine(
    (request: DueTodosRequest): boolean =>
      request.from <= request.to && Date.parse(request.to) - Date.parse(request.from) <= maximumSpan,
    { message: 'The days must be in order, and at most a year apart.' },
  );
