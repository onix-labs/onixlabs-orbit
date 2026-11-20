import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';

import type { CancelTask } from '../support/cancel-task';
import type { ReminderServiceDependencies } from './reminder-service-dependencies';
import type { UpcomingReminder } from './upcoming-reminder';

const minute: number = 60_000;
const tick: number = 30_000;
const refreshEvery: number = 10 * minute;
/** The longest reminder lead Orbit allows: four weeks. */
const longestLead: number = 28 * 24 * 60 * minute;
/** A reminder missed while the computer slept still shows if its event started this recently. */
const grace: number = 5 * minute;
/** Agents hear that a meeting is about to start this long before it does. */
const startingSoon: number = 10 * minute;

/**
 * Reminds the user before events: works out which reminders are due in the coming weeks, checks
 * every 30 seconds, shows each one once (surviving a restart), and lets the user snooze. Also tells
 * agents when a meeting is about to start.
 */
export class ReminderService {
  private readonly deps: ReminderServiceDependencies;
  private upcoming: ReadonlyArray<UpcomingReminder> = [];
  private refreshedAt: number = 0;
  private cancel: CancelTask | undefined = undefined;
  private readonly announced: Set<string> = new Set<string>();
  private isStopped: boolean = false;

  public constructor(dependencies: ReminderServiceDependencies) {
    this.deps = dependencies;
  }

  public start(): void {
    this.isStopped = false;
    this.schedule();
  }

  public stop(): void {
    this.isStopped = true;
    this.cancel?.();
  }

  /** Forgets the upcoming list, so the next check works it out again after a change. */
  public invalidate(): void {
    this.refreshedAt = 0;
  }

  /**
   * Puts a reminder off.
   * @param key The reminder.
   * @param minutes How long for.
   */
  public async snooze(key: string, minutes: number): Promise<void> {
    await this.deps.notices.snoozeReminder(key, this.deps.clock.now() + minutes * minute);
  }

  /** Checks for due reminders now. */
  public async check(): Promise<void> {
    const now: number = this.deps.clock.now();
    if (now - this.refreshedAt >= refreshEvery) {
      await this.refresh(now);
    }
    const handled: ReadonlyMap<string, number | undefined> = await this.deps.notices.reminders();
    for (const reminder of this.upcoming) {
      this.announceStartingSoon(reminder, now);
      const isHandled: boolean = handled.has(reminder.key);
      const snoozedUntil: number | undefined = handled.get(reminder.key);
      const isDue: boolean = isHandled ? snoozedUntil !== undefined && snoozedUntil <= now : reminder.fireAt <= now;
      if (!isDue || now > reminder.start + grace) {
        continue;
      }
      await this.deps.notices.markReminderFired(reminder.key, now);
      this.show(reminder, now);
    }
  }

  private schedule(): void {
    if (this.isStopped) {
      return;
    }
    this.cancel = this.deps.scheduler.after(tick, (): void => {
      void this.check()
        .catch((error: unknown): void => {
          this.deps.logger.error('calendar', 'Could not check reminders.', error);
        })
        .finally((): void => {
          this.schedule();
        });
    });
  }

  private async refresh(now: number): Promise<void> {
    const occurrences: ReadonlyArray<CalendarOccurrence> = await this.deps.occurrences(now - grace, now + longestLead);
    const zone: string = this.deps.viewTimeZone();
    this.upcoming = occurrences.flatMap((occurrence: CalendarOccurrence): ReadonlyArray<UpcomingReminder> => {
      if (occurrence.myResponse === ResponseStatus.Declined) {
        return [];
      }
      const start: number = eventTimeRange(occurrence.start, zone);
      const lead: number | undefined = occurrence.reminderMinutes;
      return [
        {
          key: `${occurrence.eventId}|${occurrence.occurrenceStart ?? occurrence.start}|${String(lead ?? 'none')}`,
          fireAt: lead === undefined ? Number.POSITIVE_INFINITY : start - lead * minute,
          start,
          occurrence,
        },
      ];
    });
    this.refreshedAt = now;
    await this.deps.notices.forgetRemindersBefore(now - 30 * 24 * 60 * minute);
  }

  private show(reminder: UpcomingReminder, now: number): void {
    const { occurrence } = reminder;
    this.deps.notifier.show(
      {
        key: reminder.key,
        title: occurrence.title,
        start: occurrence.start,
        isAllDay: occurrence.isAllDay,
        location: occurrence.location,
        onlineMeetingUrl: occurrence.onlineMeetingUrl,
        minutesUntil: Math.round((reminder.start - now) / minute),
      },
      (minutes: number): void => {
        void this.snooze(reminder.key, minutes);
      },
    );
  }

  private announceStartingSoon(reminder: UpcomingReminder, now: number): void {
    const { occurrence } = reminder;
    const key: string = `${occurrence.uid}|${occurrence.start}`;
    if (occurrence.isAllDay || this.announced.has(key) || now < reminder.start - startingSoon || now > reminder.start) {
      return;
    }
    this.announced.add(key);
    this.deps.post({
      part: OrbitPartName.Calendar,
      kind: 'calendar.event-starting-soon',
      subjectKey: key,
      summary: `${occurrence.title} starts in ${String(Math.max(0, Math.round((reminder.start - now) / minute)))} minutes`,
      details: {
        eventId: occurrence.eventId,
        title: occurrence.title,
        start: occurrence.start,
        location: occurrence.location,
        onlineMeetingUrl: occurrence.onlineMeetingUrl,
      },
      occurredAt: new Date(now).toISOString(),
    });
  }
}
