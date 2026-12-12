import type { Account } from '@shared/accounts/account';
import type { AccountProvider } from '@shared/accounts/account-provider';
import type { BusyBlock } from '@shared/calendar/models/busy-block';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { SchedulesRequest } from '@shared/calendar/requests/schedules-request';
import type { SchedulesResult } from '@shared/calendar/requests/schedules-result';

import type { CalendarAccounts } from '../calendar-accounts';
import type { CalendarService } from '../calendar-service';
import type { BusyInterval } from '../free-time/busy-interval';
import { CalendarAuthError } from '../http/calendar-auth-error';
import { CalendarHttpError } from '../http/calendar-http-error';
import { CalendarNetworkError } from '../http/calendar-network-error';
import type { CalendarProvider } from '../providers/calendar-provider';
import { unknownSchedules } from '../providers/unknown-schedules';
import type { CalendarRecord } from '../storage/calendar-record';
import type { Clock } from '../support/clock';
import { outsideWorkingHours } from './outside-working-hours';
import { suggestMeetingTimes } from './suggest-meeting-times';

function intervalOf(block: BusyBlock): BusyInterval {
  return { start: Date.parse(block.start), end: Date.parse(block.end) };
}

/**
 * When a meeting's people are free and busy, and the next times that suit everyone needed. Other
 * people's times come from the service of the calendar the meeting is on (Outlook's getSchedule,
 * Google's freeBusy), as only their organisation or a shared calendar lets them be seen; anyone
 * else, and everyone on a calendar whose service can't say, is unknown and never taken for free.
 * The user's own times come from all their calendars kept in Orbit.
 */
export class MeetingScheduler {
  public constructor(
    private readonly service: CalendarService,
    private readonly accounts: CalendarAccounts,
    private readonly providers: ReadonlyMap<AccountProvider, CalendarProvider>,
    private readonly clock: Clock,
  ) {}

  public async schedules(request: SchedulesRequest): Promise<SchedulesResult> {
    const start: number = Date.parse(request.start);
    const end: number = Date.parse(request.end);
    const emails: ReadonlyArray<string> = [
      ...new Set<string>(request.emails.map((email: string): string => email.toLowerCase())),
    ];
    const [people, mine]: [ReadonlyArray<PersonSchedule>, ReadonlyArray<BusyBlock>] = await Promise.all([
      this.peopleOf(request, emails, start, end),
      this.mine(start, end, request.ignoreEventId),
    ]);
    const optional: ReadonlySet<string> = new Set<string>(
      request.optionalEmails.map((email: string): string => email.toLowerCase()),
    );
    const busy: Array<BusyInterval> = mine.map(intervalOf);
    for (const person of people) {
      if (optional.has(person.email) || person.status !== ScheduleStatus.Known) {
        continue;
      }
      busy.push(...person.busy.filter((block: BusyBlock): boolean => block.showAs !== ShowAs.Free).map(intervalOf));
      if (person.workingHours !== undefined) {
        busy.push(...outsideWorkingHours(person.workingHours, start, end));
      }
    }
    const settings: CalendarSettings = this.service.settings();
    return {
      mine,
      people,
      suggestions: suggestMeetingTimes({
        busy,
        // Never in the past.
        start: Math.max(start, Math.ceil(this.clock.now() / 900_000) * 900_000),
        end,
        durationMinutes: request.durationMinutes,
        workingDays: settings.workingDays,
        workingHoursStart: settings.workingHoursStart,
        workingHoursEnd: settings.workingHoursEnd,
        timeZone: this.service.viewTimeZone(),
        limit: 5,
      }),
    };
  }

  private async peopleOf(
    request: SchedulesRequest,
    emails: ReadonlyArray<string>,
    start: number,
    end: number,
  ): Promise<ReadonlyArray<PersonSchedule>> {
    const calendar: CalendarRecord = await this.service.calendarRecord(request.calendarId);
    const account: Account | undefined =
      calendar.accountId === undefined ? undefined : await this.accounts.get(calendar.accountId);
    const provider: CalendarProvider | undefined =
      account === undefined ? undefined : this.providers.get(account.provider);
    if (account === undefined || provider === undefined || emails.length === 0) {
      return unknownSchedules(emails);
    }
    try {
      return await provider.fetchSchedules(account, emails, { start, end });
    } catch (error: unknown) {
      // Offline, signed out or refused: nobody's times can be seen, which the view says.
      if (
        error instanceof CalendarNetworkError ||
        error instanceof CalendarHttpError ||
        error instanceof CalendarAuthError
      ) {
        return unknownSchedules(emails);
      }
      throw error;
    }
  }

  private async mine(start: number, end: number, ignoreEventId: string | undefined): Promise<ReadonlyArray<BusyBlock>> {
    const zone: string = this.service.viewTimeZone();
    const occurrences: ReadonlyArray<CalendarOccurrence> = await this.service.listOccurrences(start, end, true);
    return occurrences
      .filter(
        (occurrence: CalendarOccurrence): boolean =>
          !occurrence.isAllDay &&
          occurrence.showAs !== ShowAs.Free &&
          occurrence.myResponse !== ResponseStatus.Declined &&
          occurrence.eventId !== ignoreEventId,
      )
      .map((occurrence: CalendarOccurrence): BusyBlock => ({
        start: new Date(eventTimeRange(occurrence.start, zone)).toISOString(),
        end: new Date(eventTimeRange(occurrence.end, zone)).toISOString(),
        showAs: occurrence.showAs ?? ShowAs.Busy,
      }));
  }
}
