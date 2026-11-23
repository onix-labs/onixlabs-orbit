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
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import type { UnsentVersion } from '@shared/calendar/models/unsent-version';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import type { UnsentRow } from './unsent-row';

/**
 * Changes that did not reach the user's accounts, each with what to do about it: after a clash,
 * both versions and a choice between them; for a refused change, Try Again and Discard.
 */
@Component({
  selector: 'app-unsent-changes',
  imports: [Button, Notice],
  templateUrl: './unsent-changes.html',
  styleUrl: './unsent-changes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnsentChanges {
  public readonly changes: InputSignal<ReadonlyArray<UnsentChange>> = input.required<ReadonlyArray<UnsentChange>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly resolve: OutputEmitterRef<ResolveUnsentRequest> = output<ResolveUnsentRequest>();

  protected readonly resolutions: typeof UnsentResolution = UnsentResolution;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly rows: Signal<ReadonlyArray<UnsentRow>> = computed<ReadonlyArray<UnsentRow>>(
    (): ReadonlyArray<UnsentRow> =>
      this.changes().map((change: UnsentChange): UnsentRow => ({
        change,
        isConflict: change.kind === UnsentChangeKind.Conflict,
        heading:
          change.kind === UnsentChangeKind.Conflict
            ? `${change.summary} clashed with a change made elsewhere`
            : `${change.summary} is not saved to ${change.calendarName === '' ? 'your account' : change.calendarName}`,
        mine: change.mine === undefined ? '' : this.describe(change.mine),
        theirs: change.theirs === undefined ? '' : this.describe(change.theirs),
      })),
  );

  protected choose(change: UnsentChange, resolution: UnsentResolution): void {
    this.resolve.emit({ id: change.id, resolution });
  }

  private describe(version: UnsentVersion): string {
    const zone: string = this.timeZone();
    const date: CivilDate = parseCivilDate(version.start) ?? civilDateOf(eventTimeRange(version.start, zone), zone);
    const day: string = formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
    const when: string = version.isAllDay ? day : `${day}, ${formatTime(eventTimeRange(version.start, zone), zone)}`;
    return `${version.title} · ${when}${version.location === '' ? '' : ` · ${version.location}`}`;
  }
}
