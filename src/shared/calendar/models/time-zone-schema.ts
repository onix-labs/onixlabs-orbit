import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTimeZone } from '../time/is-time-zone';

/**
 * Checks an IANA time zone name.
 */
export const timeZoneSchema: ZodType<string> = z.string().max(64).refine(isTimeZone, { message: 'Not a time zone.' });
