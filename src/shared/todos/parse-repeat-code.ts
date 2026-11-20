import { z, type ZodSafeParseResult } from 'zod';

import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import { Weekday } from './weekday';

/**
 * Reads a repeat code written by {@link formatRepeatCode}.
 * @param code The code.
 * @returns Returns the repeat, or `undefined` when the code is not one.
 */
export function parseRepeatCode(code: string): RepeatRule | undefined {
  const [frequency, interval, days]: ReadonlyArray<string | undefined> = code.trim().toLowerCase().split(':');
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
  return { frequency: parsed.data, interval: Math.min(999, Math.max(1, count)), weekdays };
}
