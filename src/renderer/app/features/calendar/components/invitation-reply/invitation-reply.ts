import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Switch } from '@pebble/components/switch/switch';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';

import { instantOfWallText } from '../event-dialog/instant-of-wall-text';
import type { WallText } from '../event-dialog/wall-text';
import type { ProposedTime } from './proposed-time';

/**
 * What goes with an answer to an invitation: a note to the organiser, and where the calendar's
 * service takes one (Outlook), a new time to propose, sent with Maybe or Decline.
 */
@Component({
  selector: 'app-invitation-reply',
  imports: [Switch, TextArea, TextField],
  templateUrl: './invitation-reply.html',
  styleUrl: './invitation-reply.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitationReply {
  public readonly canPropose: InputSignal<boolean> = input<boolean>(false);
  /** The meeting's own times, where a proposal starts, on the wall clock of {@link timeZone}. */
  public readonly start: InputSignal<WallText> = input.required<WallText>();
  public readonly end: InputSignal<WallText> = input.required<WallText>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly comment: ModelSignal<string> = model<string>('');

  protected readonly dateType: TextFieldType = TextFieldType.Date;
  protected readonly timeType: TextFieldType = TextFieldType.Time;
  protected readonly isProposing: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly startDate: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly startTime: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly endDate: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly endTime: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  /** The time proposed, or `undefined` when none is, or the times typed don't make one. */
  public readonly proposal: Signal<ProposedTime | undefined> = computed<ProposedTime | undefined>(
    (): ProposedTime | undefined => {
      if (!this.canPropose() || !this.isProposing()) {
        return undefined;
      }
      const start: number | undefined = instantOfWallText(
        { date: this.startDate() ?? this.start().date, time: this.startTime() ?? this.start().time },
        this.timeZone(),
      );
      const end: number | undefined = instantOfWallText(
        { date: this.endDate() ?? this.end().date, time: this.endTime() ?? this.end().time },
        this.timeZone(),
      );
      return start === undefined || end === undefined || end <= start
        ? undefined
        : { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
    },
  );
  /** Proposing, but the times typed don't make a time. */
  public readonly isProposalInvalid: Signal<boolean> = computed<boolean>(
    (): boolean => this.canPropose() && this.isProposing() && this.proposal() === undefined,
  );
}
