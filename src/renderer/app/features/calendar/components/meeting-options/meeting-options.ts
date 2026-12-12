import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Switch } from '@pebble/components/switch/switch';
import { Intent } from '@pebble/core/intent';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * How a meeting reaches its people, beside the event window's attendees: a switch that asks Outlook
 * for a Teams call or Google for a Meet call, and for one of Orbit's own calendars the mail account
 * its invitations are sent from.
 */
@Component({
  selector: 'app-meeting-options',
  imports: [Notice, Select, Switch],
  templateUrl: './meeting-options.html',
  styleUrl: './meeting-options.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeetingOptions {
  /** Where the event is saved. */
  public readonly source: InputSignal<CalendarSourceKind | undefined> = input<CalendarSourceKind | undefined>(
    undefined,
  );
  public readonly hasAttendees: InputSignal<boolean> = input<boolean>(false);
  /** The event already has a meeting link, typed or made before. */
  public readonly hasLink: InputSignal<boolean> = input<boolean>(false);
  public readonly isEditable: InputSignal<boolean> = input<boolean>(true);
  /** The organiser of a meeting on Orbit's own calendar, as saved, to keep it chosen. */
  public readonly organizerEmail: InputSignal<string> = input<string>('');
  public readonly addVideoCall: ModelSignal<boolean> = model<boolean>(false);
  public readonly organizerAccountId: ModelSignal<string> = model<string>('');

  protected readonly warning: Intent = Intent.Warning;
  protected readonly senders: WritableSignal<ReadonlyArray<InvitationSender>> = signal<ReadonlyArray<InvitationSender>>(
    [],
  );
  protected readonly isLoaded: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly videoCallLabel: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined =>
      this.source() === CalendarSourceKind.Microsoft
        ? 'Add a Teams call'
        : this.source() === CalendarSourceKind.Google
          ? 'Add a Google Meet call'
          : undefined,
  );
  protected readonly showsVideoCall: Signal<boolean> = computed<boolean>(
    (): boolean => this.isEditable() && !this.hasLink() && this.videoCallLabel() !== undefined,
  );
  protected readonly isLocalMeeting: Signal<boolean> = computed<boolean>(
    (): boolean => this.isEditable() && this.hasAttendees() && this.source() === CalendarSourceKind.Local,
  );
  protected readonly senderOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.senders().map((sender: InvitationSender): SelectOption => ({
        value: sender.accountId,
        label: sender.name === '' || sender.name === sender.email ? sender.email : `${sender.name} (${sender.email})`,
      })),
  );

  public constructor(private readonly bridge: OrbitBridge) {
    // The accounts are read once, as soon as Orbit's own calendar is chosen: people typed and saved
    // in one go are added only as the window closes, and must still have their sender.
    effect((): void => {
      if (this.isEditable() && this.source() === CalendarSourceKind.Local && !this.isLoaded()) {
        this.isLoaded.set(true);
        void this.loadSenders();
      }
    });
  }

  private async loadSenders(): Promise<void> {
    let senders: ReadonlyArray<InvitationSender>;
    try {
      senders = await this.bridge.calendar.listInvitationSenders();
    } catch {
      senders = [];
    }
    this.senders.set(senders);
    const organizer: string = this.organizerEmail().toLowerCase();
    const chosen: InvitationSender | undefined =
      senders.find((sender: InvitationSender): boolean => sender.accountId === this.organizerAccountId()) ??
      senders.find((sender: InvitationSender): boolean => sender.email.toLowerCase() === organizer) ??
      senders[0];
    this.organizerAccountId.set(chosen?.accountId ?? '');
  }
}
