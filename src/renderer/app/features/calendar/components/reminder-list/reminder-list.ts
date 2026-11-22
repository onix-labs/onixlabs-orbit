import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Intent } from '@pebble/core/intent';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import { ReminderState } from '@shared/calendar/models/reminder-state';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import type { ReminderRow } from './reminder-row';

const stateLabels: ReadonlyMap<ReminderState, string> = new Map<ReminderState, string>([
  [ReminderState.Due, 'Now'],
  [ReminderState.Snoozed, 'Snoozed'],
  [ReminderState.Missed, 'Missed'],
]);

/**
 * The reminders that are due, snoozed or were missed while Orbit was away, with Snooze, Dismiss,
 * Open and Join at hand, so a dismissed or missed notification is never the only trace.
 */
@Component({
  selector: 'app-reminder-list',
  imports: [Badge, Button],
  templateUrl: './reminder-list.html',
  styleUrl: './reminder-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReminderList {
  public readonly reminders: InputSignal<ReadonlyArray<ReminderItem>> = input.required<ReadonlyArray<ReminderItem>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly snooze: OutputEmitterRef<ReminderItem> = output<ReminderItem>();
  public readonly dismiss: OutputEmitterRef<ReminderItem> = output<ReminderItem>();
  public readonly open: OutputEmitterRef<ReminderItem> = output<ReminderItem>();
  public readonly join: OutputEmitterRef<ReminderItem> = output<ReminderItem>();

  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly count: Signal<string> = computed<string>((): string => String(this.reminders().length));
  protected readonly rows: Signal<ReadonlyArray<ReminderRow>> = computed<ReadonlyArray<ReminderRow>>(
    (): ReadonlyArray<ReminderRow> => {
      const zone: string = this.timeZone();
      return this.reminders().map((reminder: ReminderItem): ReminderRow => {
        const isAllDay: boolean = /^\d{4}-\d{2}-\d{2}$/.test(reminder.start);
        const date: CivilDate =
          (isAllDay ? parseCivilDate(reminder.start) : undefined) ??
          civilDateOf(eventTimeRange(reminder.start, zone), zone);
        const day: string = formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
        return {
          reminder,
          state: stateLabels.get(reminder.state) ?? '',
          when: isAllDay ? day : `${day}, ${formatTime(eventTimeRange(reminder.start, zone), zone)}`,
          canJoin: /^https:\/\//i.test(reminder.onlineMeetingUrl),
        };
      });
    },
  );
}
