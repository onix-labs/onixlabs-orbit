import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { allReminderMinutes } from '@shared/calendar/models/all-reminder-minutes';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import { ReminderState } from '@shared/calendar/models/reminder-state';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';

import type { ReminderMark } from '../storage/reminder-mark';
import type { CancelTask } from '../support/cancel-task';
import type { ReminderNotice } from './reminder-notice';
import type { ReminderServiceDependencies } from './reminder-service-dependencies';
import type { UpcomingReminder } from './upcoming-reminder';

const minute: number = 60_000;
const tick: number = 30_000;
const refreshEvery: number = 10 * minute;
/** The longest reminder lead Orbit allows: four weeks. */
const longestLead: number = 28 * 24 * 60 * minute;
/** A reminder shown this late after its event began still counts as on time. */
const grace: number = 5 * minute;
/**
 * A reminder missed while Orbit was away (the computer asleep, Orbit not running) is listed in the
 * "while you were away" summary if its event began within this long.
 */
const missedWindow: number = 12 * 60 * minute;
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
    this.deps.changed?.();
  }

  /**
   * Checks for due reminders now. A snoozed one comes back at the chosen time, whenever its event
   * began; one missed while Orbit was away goes in a single "while you were away" summary.
   */
  public async check(): Promise<void> {
    const now: number = this.deps.clock.now();
    if (now - this.refreshedAt >= refreshEvery) {
      await this.refresh(now);
    }
    const marks: ReadonlyMap<string, ReminderMark> = await this.deps.notices.reminders();
    const missed: Array<UpcomingReminder> = [];
    // Two reminders of one event due at once (Orbit opened between them) show once, as the latest.
    const shown: Map<string, UpcomingReminder> = new Map<string, UpcomingReminder>();
    let changed: boolean = false;
    for (const reminder of this.upcoming) {
      this.announceStartingSoon(reminder, now);
      const mark: ReminderMark | undefined = marks.get(reminder.key);
      if (mark?.snoozedUntil !== undefined) {
        if (mark.snoozedUntil <= now) {
          await this.deps.notices.markReminderFired(reminder.key, now);
          this.show(reminder, now);
          changed = true;
        }
        continue;
      }
      if (mark !== undefined || reminder.fireAt > now) {
        continue;
      }
      if (now <= reminder.start + grace) {
        await this.deps.notices.markReminderFired(reminder.key, now);
        const other: UpcomingReminder | undefined = shown.get(reminder.occurrenceKey);
        if (other === undefined || (reminder.lead ?? 0) < (other.lead ?? 0)) {
          shown.set(reminder.occurrenceKey, reminder);
        }
        changed = true;
      } else if (now <= reminder.start + missedWindow) {
        await this.deps.notices.markReminderFired(reminder.key, now, true);
        missed.push(reminder);
        changed = true;
      }
    }
    for (const reminder of shown.values()) {
      this.show(reminder, now);
    }
    if (missed.length > 0) {
      // An event whose day-before and ten-minute reminders were both missed is listed once.
      const once: ReadonlyArray<UpcomingReminder> = [
        ...new Map<string, UpcomingReminder>(
          missed.map((reminder: UpcomingReminder): [string, UpcomingReminder] => [reminder.occurrenceKey, reminder]),
        ).values(),
      ];
      this.deps.notifier.showMissed(
        once.map((reminder: UpcomingReminder): ReminderNotice => this.noticeOf(reminder, now)),
      );
    }
    if (changed) {
      this.deps.changed?.();
    }
  }

  /**
   * The reminders to list: shown and not yet dismissed while their event lasts, snoozed, or
   * missed while Orbit was away. An event with several reminders is listed once, by its latest.
   */
  public async list(): Promise<ReadonlyArray<ReminderItem>> {
    const latest: Map<string, readonly [UpcomingReminder, ReminderItem]> = new Map<
      string,
      readonly [UpcomingReminder, ReminderItem]
    >();
    for (const [reminder, item] of await this.listed()) {
      const kept: readonly [UpcomingReminder, ReminderItem] | undefined = latest.get(reminder.occurrenceKey);
      if (kept === undefined || (reminder.lead ?? 0) < (kept[0].lead ?? 0)) {
        latest.set(reminder.occurrenceKey, [reminder, item]);
      }
    }
    return [...latest.values()].map(([, item]: readonly [UpcomingReminder, ReminderItem]): ReminderItem => item);
  }

  private async listed(): Promise<ReadonlyArray<readonly [UpcomingReminder, ReminderItem]>> {
    const now: number = this.deps.clock.now();
    if (now - this.refreshedAt >= refreshEvery) {
      await this.refresh(now);
    }
    const marks: ReadonlyMap<string, ReminderMark> = await this.deps.notices.reminders();
    const zone: string = this.deps.viewTimeZone();
    return this.upcoming.flatMap(
      (reminder: UpcomingReminder): ReadonlyArray<readonly [UpcomingReminder, ReminderItem]> => {
        const mark: ReminderMark | undefined = marks.get(reminder.key);
        if (mark === undefined || mark.dismissedAt !== undefined) {
          return [];
        }
        const isSnoozed: boolean = mark.snoozedUntil !== undefined && mark.snoozedUntil > now;
        const hasEnded: boolean = eventTimeRange(reminder.occurrence.end, zone) <= now;
        if (!isSnoozed && (mark.firedAt === undefined || (hasEnded && !mark.wasMissed))) {
          return [];
        }
        const { occurrence } = reminder;
        return [
          [
            reminder,
            {
              key: reminder.key,
              state: isSnoozed ? ReminderState.Snoozed : mark.wasMissed ? ReminderState.Missed : ReminderState.Due,
              eventId: occurrence.eventId,
              title: occurrence.title,
              start: occurrence.start,
              occurrenceStart: occurrence.occurrenceStart,
              onlineMeetingUrl: occurrence.onlineMeetingUrl,
              snoozedUntil: isSnoozed ? new Date(mark.snoozedUntil ?? now).toISOString() : undefined,
            },
          ],
        ];
      },
    );
  }

  /**
   * Takes a reminder off the list, with its event's earlier reminders that already came; one still
   * to come (ten minutes before, after the day-before one) comes as usual.
   */
  public async dismiss(key: string): Promise<void> {
    const now: number = this.deps.clock.now();
    const dismissed: UpcomingReminder | undefined = this.upcoming.find(
      (reminder: UpcomingReminder): boolean => reminder.key === key,
    );
    const keys: ReadonlyArray<string> = [
      key,
      ...this.upcoming
        .filter(
          (reminder: UpcomingReminder): boolean =>
            reminder.key !== key && reminder.occurrenceKey === dismissed?.occurrenceKey && reminder.fireAt <= now,
        )
        .map((reminder: UpcomingReminder): string => reminder.key),
    ];
    for (const each of keys) {
      await this.deps.notices.dismissReminder(each, now);
    }
    this.deps.changed?.();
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
    const occurrences: ReadonlyArray<CalendarOccurrence> = await this.deps.occurrences(
      now - missedWindow,
      now + longestLead,
    );
    const zone: string = this.deps.viewTimeZone();
    this.upcoming = occurrences.flatMap((occurrence: CalendarOccurrence): ReadonlyArray<UpcomingReminder> => {
      if (occurrence.myResponse === ResponseStatus.Declined) {
        return [];
      }
      const start: number = eventTimeRange(occurrence.start, zone);
      const occurrenceKey: string = `${occurrence.eventId}|${occurrence.occurrenceStart ?? occurrence.start}`;
      const leads: ReadonlyArray<number | undefined> = allReminderMinutes(occurrence);
      // An occurrence without a reminder still tells agents that it is about to start.
      return (leads.length === 0 ? [undefined] : leads).map((lead: number | undefined): UpcomingReminder => ({
        key: `${occurrenceKey}|${String(lead ?? 'none')}`,
        occurrenceKey,
        lead,
        fireAt: lead === undefined ? Number.POSITIVE_INFINITY : start - lead * minute,
        start,
        occurrence,
      }));
    });
    this.refreshedAt = now;
    await this.deps.notices.forgetRemindersBefore(now - 30 * 24 * 60 * minute);
  }

  private show(reminder: UpcomingReminder, now: number): void {
    this.deps.notifier.show(this.noticeOf(reminder, now), (minutes: number): void => {
      void this.snooze(reminder.key, minutes);
    });
  }

  private noticeOf(reminder: UpcomingReminder, now: number): ReminderNotice {
    const { occurrence } = reminder;
    return {
      key: reminder.key,
      title: occurrence.title,
      start: occurrence.start,
      isAllDay: occurrence.isAllDay,
      location: occurrence.location,
      onlineMeetingUrl: occurrence.onlineMeetingUrl,
      minutesUntil: Math.round((reminder.start - now) / minute),
    };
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
