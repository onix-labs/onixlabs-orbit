import type { BusyBlock } from '@shared/calendar/models/busy-block';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';

import type { GoogleBusyDto } from './google-busy-dto';
import type { GoogleFreeBusyDto } from './google-free-busy-dto';

/**
 * Turns one calendar of Google's `freeBusy` answer into a person's schedule. Google answers a
 * calendar it can't show with errors, or with no entry at all: that person is unknown, never free.
 * @param email The person.
 * @param dto Their entry, if Google sent one.
 * @returns Returns their schedule.
 */
export function personScheduleOfGoogle(email: string, dto: GoogleFreeBusyDto | undefined): PersonSchedule {
  if (dto === undefined || (dto.errors ?? []).length > 0) {
    return { email, status: ScheduleStatus.Unknown, busy: [] };
  }
  const busy: ReadonlyArray<BusyBlock> = (dto.busy ?? []).flatMap((span: GoogleBusyDto): ReadonlyArray<BusyBlock> => {
    const start: number = Date.parse(span.start);
    const end: number = Date.parse(span.end);
    return Number.isNaN(start) || Number.isNaN(end) || end <= start
      ? []
      : [{ start: new Date(start).toISOString(), end: new Date(end).toISOString(), showAs: ShowAs.Busy }];
  });
  return { email, status: ScheduleStatus.Known, busy };
}
