import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';

/**
 * Everyone's times as unknown: what a service that can't say answers, never "free".
 * @param emails The people.
 * @returns Returns a schedule for each, unknown.
 */
export function unknownSchedules(emails: ReadonlyArray<string>): ReadonlyArray<PersonSchedule> {
  return emails.map((email: string): PersonSchedule => ({ email, status: ScheduleStatus.Unknown, busy: [] }));
}
