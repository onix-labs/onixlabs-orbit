import type { FreeSlot } from '@shared/calendar/requests/free-slot';

import { findFreeSlots } from '../free-time/find-free-slots';
import type { MeetingTimeQuery } from './meeting-time-query';

/** Suggestions in one free span are this far apart at least, so a long free afternoon offers a few. */
const smallestGap: number = 30 * 60_000;

/**
 * The next times a meeting of the given length suits everyone needed, inside the user's working
 * hours: a few from each free span, earliest first.
 * @param query What to look for.
 * @returns Returns the times, each as long as the meeting.
 */
export function suggestMeetingTimes(query: MeetingTimeQuery): ReadonlyArray<FreeSlot> {
  const duration: number = query.durationMinutes * 60_000;
  const step: number = Math.max(duration, smallestGap);
  const spans: ReadonlyArray<FreeSlot> = findFreeSlots({
    busy: query.busy,
    start: query.start,
    end: query.end,
    durationMinutes: query.durationMinutes,
    workingHoursOnly: true,
    workingDays: query.workingDays,
    workingHoursStart: query.workingHoursStart,
    workingHoursEnd: query.workingHoursEnd,
    timeZone: query.timeZone,
    limit: query.limit,
  });
  const times: Array<FreeSlot> = [];
  for (const span of spans) {
    const spanEnd: number = Date.parse(span.end);
    for (let start: number = Date.parse(span.start); start + duration <= spanEnd; start += step) {
      if (times.length >= query.limit) {
        return times;
      }
      times.push({ start: new Date(start).toISOString(), end: new Date(start + duration).toISOString() });
      if (times.filter((time: FreeSlot): boolean => time.start >= span.start).length >= 3) {
        break;
      }
    }
  }
  return times;
}
