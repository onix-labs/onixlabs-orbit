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
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { calendarColorClass } from '../../calendar-color-class';
import { formatDate } from '../../layout/format-date';
import { formatOccurrenceTime } from '../../layout/format-occurrence-time';
import type { InvitationAnswer } from './invitation-answer';
import type { InvitationRow } from './invitation-row';

/**
 * Invitations waiting for an answer, with accept, maybe and decline at hand.
 */
@Component({
  selector: 'app-invitation-list',
  imports: [Badge, Button],
  templateUrl: './invitation-list.html',
  styleUrl: './invitation-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitationList {
  public readonly invitations: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly answer: OutputEmitterRef<InvitationAnswer> = output<InvitationAnswer>();
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();

  protected readonly responses: typeof InvitationResponse = InvitationResponse;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly info: Intent = Intent.Info;
  protected readonly count: Signal<string> = computed<string>((): string => String(this.invitations().length));
  protected readonly rows: Signal<ReadonlyArray<InvitationRow>> = computed<ReadonlyArray<InvitationRow>>(
    (): ReadonlyArray<InvitationRow> => {
      const zone: string = this.timeZone();
      return this.invitations().map((occurrence: CalendarOccurrence): InvitationRow => {
        const date: CivilDate =
          parseCivilDate(occurrence.start) ?? civilDateOf(eventTimeRange(occurrence.start, zone), zone);
        return {
          occurrence,
          when: `${formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}, ${formatOccurrenceTime(occurrence, zone)}`,
          colorClass: calendarColorClass('invitation', occurrence.color),
        };
      });
    },
  );

  protected reply(occurrence: CalendarOccurrence, response: InvitationResponse): void {
    this.answer.emit({ occurrence, response });
  }
}
