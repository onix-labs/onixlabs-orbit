import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { BusyBlock } from '@shared/calendar/models/busy-block';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import type { WorkingHours } from '@shared/calendar/models/working-hours';
import type { FreeSlot } from '@shared/calendar/requests/free-slot';
import type { SchedulesResult } from '@shared/calendar/requests/schedules-result';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { formatTime } from '../../layout/format-time';
import type { ProposedTime } from '../invitation-reply/proposed-time';
import type { ScheduleBlock } from './schedule-block';
import type { ScheduleRow } from './schedule-row';
import type { ScheduleSuggestion } from './schedule-suggestion';
import { spanOnRow } from './span-on-row';

const hour: number = 3_600_000;
const quarter: number = 15 * 60_000;
/** The hours of the day the view shows, on the user's clock. */
const firstHour: number = 7;
const lastHour: number = 21;

const kindLabels: Readonly<Record<string, string>> = {
  busy: 'Busy',
  tentative: 'Tentative',
  away: 'Away',
};

/**
 * When a meeting's people are free and busy, on the day it is planned: one row for the user and
 * one for each person, busy times shaded, anyone whose times can't be seen marked unknown (never
 * free), and the meeting's own time as a band that can be dragged (or moved with ← and →) to
 * another time. Find a time lists the next few times that suit everyone needed, in working hours.
 */
@Component({
  selector: 'app-scheduling-view',
  imports: [Button, Notice],
  templateUrl: './scheduling-view.html',
  styleUrl: './scheduling-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulingView {
  public readonly calendarId: InputSignal<string> = input.required<string>();
  public readonly attendees: InputSignal<ReadonlyArray<AttendeeDraft>> = input.required<ReadonlyArray<AttendeeDraft>>();
  /** The meeting's start and end, in milliseconds since the epoch. */
  public readonly start: InputSignal<number> = input.required<number>();
  public readonly end: InputSignal<number> = input.required<number>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  /** The event being changed, whose own time doesn't count against the user. */
  public readonly eventId: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly timesChange: OutputEmitterRef<ProposedTime> = output<ProposedTime>();

  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly info: Intent = Intent.Info;
  protected readonly isOpen: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isFinding: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isLoading: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly failed: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly result: WritableSignal<SchedulesResult | undefined> = signal<SchedulesResult | undefined>(
    undefined,
  );
  /** How far the band is being dragged, in milliseconds. */
  protected readonly dragShift: WritableSignal<number> = signal<number>(0);

  /** The day shown: the meeting's, on the user's clock. */
  protected readonly day: Signal<CivilDate> = computed<CivilDate>((): CivilDate =>
    civilDateOf(this.start(), this.timeZone()),
  );
  protected readonly rowStart: Signal<number> = computed<number>(
    (): number => startOfDay(this.day(), this.timeZone()) + firstHour * hour,
  );
  protected readonly rowEnd: Signal<number> = computed<number>(
    (): number => startOfDay(this.day(), this.timeZone()) + lastHour * hour,
  );
  protected readonly hours: Signal<ReadonlyArray<ScheduleBlock>> = computed<ReadonlyArray<ScheduleBlock>>(
    (): ReadonlyArray<ScheduleBlock> =>
      Array.from({ length: lastHour - firstHour }, (_unused: unknown, index: number): ScheduleBlock | undefined => {
        const at: number = this.rowStart() + index * hour;
        return spanOnRow(
          String(at),
          at,
          at + hour,
          this.rowStart(),
          this.rowEnd(),
          'hour',
          formatTime(at, this.timeZone()),
        );
      }).filter((block: ScheduleBlock | undefined): block is ScheduleBlock => block !== undefined),
  );
  protected readonly band: Signal<ScheduleBlock | undefined> = computed<ScheduleBlock | undefined>(
    (): ScheduleBlock | undefined => {
      const shift: number = this.dragShift();
      return spanOnRow(
        'meeting',
        this.start() + shift,
        this.end() + shift,
        this.rowStart(),
        this.rowEnd(),
        'meeting',
        `The meeting, ${formatTime(this.start() + shift, this.timeZone())} to ${formatTime(this.end() + shift, this.timeZone())}`,
      );
    },
  );
  /** Where the meeting starts on the row, in minutes, for a screen reader's slider. */
  protected readonly bandMinutes: Signal<number> = computed<number>((): number =>
    Math.round((this.start() + this.dragShift() - this.rowStart()) / 60_000),
  );
  protected readonly rowMinutes: number = (lastHour - firstHour) * 60;
  protected readonly rows: Signal<ReadonlyArray<ScheduleRow>> = computed<ReadonlyArray<ScheduleRow>>(
    (): ReadonlyArray<ScheduleRow> => {
      const result: SchedulesResult | undefined = this.result();
      if (result === undefined) {
        return [];
      }
      const people: ReadonlyMap<string, PersonSchedule> = new Map<string, PersonSchedule>(
        result.people.map((person: PersonSchedule): [string, PersonSchedule] => [person.email, person]),
      );
      return [
        {
          email: '',
          label: 'You',
          isOptional: false,
          isUnknown: false,
          blocks: this.blocksOf(result.mine),
          workingHours: '',
          offHours: [],
        },
        ...this.attendees().map((attendee: AttendeeDraft): ScheduleRow => {
          const schedule: PersonSchedule | undefined = people.get(attendee.email.toLowerCase());
          const isUnknown: boolean = schedule === undefined || schedule.status === ScheduleStatus.Unknown;
          return {
            email: attendee.email,
            label: attendee.name === '' ? attendee.email : attendee.name,
            isOptional: attendee.isOptional,
            isUnknown,
            blocks: isUnknown || schedule === undefined ? [] : this.blocksOf(schedule.busy),
            workingHours: schedule?.workingHours === undefined ? '' : this.describeHours(schedule.workingHours),
            offHours: schedule?.workingHours === undefined ? [] : this.offHoursOf(schedule.workingHours),
          };
        }),
      ];
    },
  );
  protected readonly hasUnknown: Signal<boolean> = computed<boolean>((): boolean =>
    this.rows().some((row: ScheduleRow): boolean => row.isUnknown),
  );
  protected readonly suggestions: Signal<ReadonlyArray<ScheduleSuggestion>> = computed<
    ReadonlyArray<ScheduleSuggestion>
  >((): ReadonlyArray<ScheduleSuggestion> => {
    const zone: string = this.timeZone();
    const day: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: zone,
    });
    return (this.result()?.suggestions ?? []).map((slot: FreeSlot): ScheduleSuggestion => ({
      start: slot.start,
      end: slot.end,
      label: `${day.format(Date.parse(slot.start))}, ${formatTime(Date.parse(slot.start), zone)} to ${formatTime(Date.parse(slot.end), zone)}`,
    }));
  });

  /** What the times were last asked for with, so a drag or a new person asks again, but nothing else does. */
  private readonly question: Signal<string> = computed<string>((): string =>
    JSON.stringify([
      this.calendarId(),
      this.attendees().map((attendee: AttendeeDraft): string => `${attendee.email}:${String(attendee.isOptional)}`),
      startOfDay(this.day(), this.timeZone()),
      Math.round((this.end() - this.start()) / 60_000),
      this.eventId() ?? '',
    ]),
  );
  private asked: number = 0;
  private dragFrom: number | undefined = undefined;
  private dragWidth: number = 1;

  public constructor(private readonly bridge: OrbitBridge) {
    // Asks the main process again when the question changes, while the view is open.
    effect((): void => {
      this.question();
      if (this.isOpen()) {
        void this.load();
      }
    });
  }

  protected toggle(): void {
    this.isOpen.update((isOpen: boolean): boolean => !isOpen);
  }

  protected findTime(): void {
    this.isFinding.set(true);
  }

  protected choose(suggestion: ScheduleSuggestion): void {
    this.timesChange.emit({ start: suggestion.start, end: suggestion.end });
  }

  protected startDrag(event: PointerEvent): void {
    const track: Element | null = event.currentTarget instanceof Element ? event.currentTarget.parentElement : null;
    this.dragWidth = Math.max(1, track?.getBoundingClientRect().width ?? 1);
    this.dragFrom = event.clientX;
    if (event.currentTarget instanceof Element) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
  }

  protected drag(event: PointerEvent): void {
    if (this.dragFrom === undefined) {
      return;
    }
    const span: number = this.rowEnd() - this.rowStart();
    this.dragShift.set(Math.round((((event.clientX - this.dragFrom) / this.dragWidth) * span) / quarter) * quarter);
  }

  protected endDrag(): void {
    if (this.dragFrom === undefined) {
      return;
    }
    this.dragFrom = undefined;
    this.moveBy(this.dragShift());
    this.dragShift.set(0);
  }

  protected onBandKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.moveBy(event.key === 'ArrowLeft' ? -quarter : quarter);
    }
  }

  private moveBy(shift: number): void {
    if (shift === 0) {
      return;
    }
    this.timesChange.emit({
      start: new Date(this.start() + shift).toISOString(),
      end: new Date(this.end() + shift).toISOString(),
    });
  }

  private async load(): Promise<void> {
    const calendarId: string = this.calendarId();
    const attendees: ReadonlyArray<AttendeeDraft> = this.attendees();
    if (!isCalendarId(calendarId) || attendees.length === 0) {
      this.result.set(undefined);
      return;
    }
    const ask: number = ++this.asked;
    const from: number = startOfDay(this.day(), this.timeZone());
    this.isLoading.set(true);
    try {
      const result: SchedulesResult = await this.bridge.calendar.getSchedules({
        calendarId,
        emails: attendees.map((attendee: AttendeeDraft): string => attendee.email),
        optionalEmails: attendees
          .filter((attendee: AttendeeDraft): boolean => attendee.isOptional)
          .map((attendee: AttendeeDraft): string => attendee.email),
        start: new Date(from).toISOString(),
        end: new Date(startOfDay(addDays(this.day(), 7), this.timeZone())).toISOString(),
        durationMinutes: Math.max(5, Math.round((this.end() - this.start()) / 60_000)),
        ...(this.eventId() === undefined ? {} : { ignoreEventId: this.eventId() }),
      });
      if (ask === this.asked) {
        this.result.set(result);
        this.failed.set(false);
      }
    } catch {
      if (ask === this.asked) {
        this.failed.set(true);
      }
    } finally {
      if (ask === this.asked) {
        this.isLoading.set(false);
      }
    }
  }

  private blocksOf(busy: ReadonlyArray<BusyBlock>): ReadonlyArray<ScheduleBlock> {
    return busy.flatMap((block: BusyBlock, index: number): ReadonlyArray<ScheduleBlock> => {
      const start: number = Date.parse(block.start);
      const end: number = Date.parse(block.end);
      const placed: ScheduleBlock | undefined = spanOnRow(
        `${String(index)}-${block.start}`,
        start,
        end,
        this.rowStart(),
        this.rowEnd(),
        block.showAs,
        `${kindLabels[block.showAs] ?? 'Busy'} ${formatTime(start, this.timeZone())} to ${formatTime(end, this.timeZone())}`,
      );
      return placed === undefined ? [] : [placed];
    });
  }

  /** Their working hours on the day shown, read on their clock and said on the user's. */
  private workDay(hours: WorkingHours): readonly [number, number] | undefined {
    const theirDay: CivilDate = civilDateOf(this.start(), hours.timeZone);
    if (!hours.days.includes(weekdayOf(theirDay))) {
      return undefined;
    }
    const at: (minutes: number) => number = (minutes: number): number =>
      minutes >= 1440
        ? startOfDay(addDays(theirDay, 1), hours.timeZone)
        : instantFromZoned(
            { ...theirDay, hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0 },
            hours.timeZone,
          );
    return [at(hours.start), at(hours.end)];
  }

  private describeHours(hours: WorkingHours): string {
    const day: readonly [number, number] | undefined = this.workDay(hours);
    if (day === undefined) {
      return 'Not working this day';
    }
    const zone: string = this.timeZone();
    const own: string = hours.timeZone === zone ? '' : ` (${hours.timeZone})`;
    return `Works ${formatTime(day[0], zone)} to ${formatTime(day[1], zone)}${own}`;
  }

  private offHoursOf(hours: WorkingHours): ReadonlyArray<ScheduleBlock> {
    const day: readonly [number, number] | undefined = this.workDay(hours);
    const spans: ReadonlyArray<readonly [number, number]> =
      day === undefined
        ? [[this.rowStart(), this.rowEnd()]]
        : [
            [this.rowStart(), day[0]],
            [day[1], this.rowEnd()],
          ];
    return spans.flatMap((span: readonly [number, number], index: number): ReadonlyArray<ScheduleBlock> => {
      const placed: ScheduleBlock | undefined = spanOnRow(
        `off-${String(index)}`,
        span[0],
        span[1],
        this.rowStart(),
        this.rowEnd(),
        'off',
        'Outside working hours',
      );
      return placed === undefined ? [] : [placed];
    });
  }
}
