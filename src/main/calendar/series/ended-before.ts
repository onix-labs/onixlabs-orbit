import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { formatInstant } from '@shared/calendar/time/format-instant';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';

/**
 * A series' rule ended just before one of its occurrences, for "this and following": UNTIL a
 * second before it (the day before, for an all-day series), and no COUNT, as RFC 5545 allows only
 * one of the two.
 * @param rule The series' rule.
 * @param occurrenceStart The first occurrence the series no longer has.
 * @returns Returns the rule.
 */
export function endedBefore(rule: RecurrenceRule, occurrenceStart: string): RecurrenceRule {
  const instant: number | undefined = parseInstant(occurrenceStart);
  const date: CivilDate | undefined = parseCivilDate(occurrenceStart);
  const until: string | undefined =
    /^\d{4}-\d{2}-\d{2}$/.test(occurrenceStart) && date !== undefined
      ? formatCivilDate(addDays(date, -1))
      : instant === undefined
        ? undefined
        : formatInstant(instant - 1000);
  const ended: RecurrenceRule = { ...rule, original: undefined, count: undefined, until };
  // A rule only another app can describe keeps its text, with its end replaced.
  return rule.original === undefined
    ? ended
    : {
        ...ended,
        original: `${rule.original.replace(/;?(COUNT|UNTIL)=[^;]*/gi, '')};UNTIL=${formatRecurrenceRule(ended).replace(/^.*UNTIL=([^;]*).*$/, '$1')}`,
      };
}
