import type { BusyBlock } from '@shared/calendar/models/busy-block';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import type { WorkingHours } from '@shared/calendar/models/working-hours';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';
import { Weekday } from '@shared/calendar/time/weekday';

import type { GraphScheduleDto } from './graph-schedule-dto';
import type { GraphScheduleItemDto } from './graph-schedule-item-dto';
import type { GraphWorkingHoursDto } from './graph-working-hours-dto';

const showAsOf: ReadonlyMap<string, ShowAs> = new Map<string, ShowAs>([
  ['busy', ShowAs.Busy],
  ['tentative', ShowAs.Tentative],
  ['oof', ShowAs.Away],
  ['workingElsewhere', ShowAs.Busy],
]);

const weekdays: ReadonlyMap<string, Weekday> = new Map<string, Weekday>([
  ['sunday', Weekday.Sunday],
  ['monday', Weekday.Monday],
  ['tuesday', Weekday.Tuesday],
  ['wednesday', Weekday.Wednesday],
  ['thursday', Weekday.Thursday],
  ['friday', Weekday.Friday],
  ['saturday', Weekday.Saturday],
]);

function instantOf(text: string): string | undefined {
  // Asked for in UTC (the Prefer header), Graph writes times without a zone.
  const value: number = Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return Number.isNaN(value) ? undefined : new Date(value).toISOString();
}

function minutesOf(text: string | null | undefined): number | undefined {
  const match: RegExpExecArray | null = /^(\d{2}):(\d{2})/.exec(text ?? '');
  return match === null ? undefined : Number(match[1]) * 60 + Number(match[2]);
}

function workingHoursOf(dto: GraphWorkingHoursDto | null | undefined): WorkingHours | undefined {
  const start: number | undefined = minutesOf(dto?.startTime);
  const end: number | undefined = minutesOf(dto?.endTime);
  const zone: string | undefined = ianaTimeZoneFor(dto?.timeZone?.name ?? undefined);
  if (dto === null || dto === undefined || start === undefined || end === undefined || zone === undefined) {
    return undefined;
  }
  return {
    days: (dto.daysOfWeek ?? []).flatMap((day: string): ReadonlyArray<Weekday> => {
      const weekday: Weekday | undefined = weekdays.get(day.toLowerCase());
      return weekday === undefined ? [] : [weekday];
    }),
    start,
    end: end === 0 ? 1440 : end,
    timeZone: zone,
  };
}

/**
 * Turns one person of Graph's `getSchedule` answer into their schedule. Someone Graph answers with
 * an error for (another organisation, a calendar not shared) is unknown, never free.
 * @param dto The person, as Graph sent them.
 * @returns Returns their schedule.
 */
export function personScheduleOfGraph(dto: GraphScheduleDto): PersonSchedule {
  if (dto.error !== null && dto.error !== undefined) {
    return { email: dto.scheduleId.toLowerCase(), status: ScheduleStatus.Unknown, busy: [] };
  }
  const busy: ReadonlyArray<BusyBlock> = (dto.scheduleItems ?? []).flatMap(
    (item: GraphScheduleItemDto): ReadonlyArray<BusyBlock> => {
      const showAs: ShowAs | undefined = showAsOf.get(item.status ?? 'busy');
      const start: string | undefined = instantOf(item.start.dateTime);
      const end: string | undefined = instantOf(item.end.dateTime);
      return showAs === undefined || start === undefined || end === undefined || end <= start
        ? []
        : [{ start, end, showAs }];
    },
  );
  const workingHours: WorkingHours | undefined = workingHoursOf(dto.workingHours);
  return {
    email: dto.scheduleId.toLowerCase(),
    status: ScheduleStatus.Known,
    busy,
    ...(workingHours === undefined ? {} : { workingHours }),
  };
}
