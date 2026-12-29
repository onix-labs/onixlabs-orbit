import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import { isoDateSchema } from './iso-date-schema';
import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import { Weekday } from './weekday';

/**
 * Reads a repeat code written by {@link formatRepeatCode}.
 * @param code The code.
 * @returns Returns the repeat, or `undefined` when the code is not one.
 */
export function parseRepeatCode(code: string): RepeatRule | undefined {
  const [main, ...options]: ReadonlyArray<string> = code.trim().toLowerCase().split(';');
  const [frequency, interval, days]: ReadonlyArray<string | undefined> = (main ?? '').split(':');
  const count: number = Number(interval ?? '1');
  const parsed: ZodSafeParseResult<RepeatFrequency> = z.enum(RepeatFrequency).safeParse(frequency);
  if (!parsed.success || !Number.isInteger(count)) {
    return undefined;
  }
  const weekdays: Array<Weekday> = [];
  for (const day of (days ?? '').split('+')) {
    const weekday: ZodSafeParseResult<Weekday> = z.enum(Weekday).safeParse(day);
    if (weekday.success) {
      weekdays.push(weekday.data);
    }
  }
  const option: (name: string) => string | undefined = (name: string): string | undefined =>
    options.find((part: string): boolean => part.startsWith(`${name}=`))?.slice(name.length + 1);
  const week: ZodSafeParseResult<number> = z.coerce
    .number()
    .pipe(z.union([z.literal(-1), z.int().min(1).max(4)]))
    .safeParse(option('week'));
  const until: ZodSafeParseResult<string> = isoDateSchema.safeParse(option('until'));
  return {
    frequency: parsed.data,
    interval: Math.min(999, Math.max(1, count)),
    weekdays,
    ...(week.success ? { weekOfMonth: week.data } : {}),
    ...(until.success ? { until: until.data } : {}),
  };
}
