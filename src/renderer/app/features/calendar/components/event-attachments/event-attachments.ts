import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  type InputSignal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EventAttachmentRisk } from '@shared/calendar/models/event-attachment-risk';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/** What the list says about an attachment that didn't open. */
interface HeldBack {
  readonly attachment: EventAttachment;
  readonly risk: EventAttachmentRisk;
}

function sizeOf(bytes: number): string {
  if (bytes <= 0) {
    return '';
  }
  if (bytes < 1024 * 1024) {
    return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The files attached to an event, each opened safely on request: a PDF in Orbit's PDF window, a
 * link to Drive or iCloud in the browser, and anything whose content doesn't match its name only
 * once the user agrees. Programs and scripts are never opened.
 */
@Component({
  selector: 'app-event-attachments',
  imports: [Button, Icon, Notice],
  templateUrl: './event-attachments.html',
  styleUrl: './event-attachments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventAttachments {
  public readonly eventId: InputSignal<CalendarEventId> = input.required<CalendarEventId>();
  protected readonly attachments: WritableSignal<ReadonlyArray<EventAttachment>> = signal<
    ReadonlyArray<EventAttachment>
  >([]);
  protected readonly heldBack: WritableSignal<HeldBack | undefined> = signal<HeldBack | undefined>(undefined);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly risks: typeof EventAttachmentRisk = EventAttachmentRisk;

  public constructor(private readonly bridge: OrbitBridge) {
    effect((): void => {
      const eventId: CalendarEventId = this.eventId();
      untracked((): void => {
        void this.load(eventId);
      });
    });
  }

  protected sizeOf(attachment: EventAttachment): string {
    return sizeOf(attachment.size);
  }

  protected async open(attachment: EventAttachment, isConfirmed: boolean = false): Promise<void> {
    this.heldBack.set(undefined);
    this.error.set(undefined);
    if (attachment.url !== undefined) {
      await this.bridge.app.openExternal({ url: attachment.url });
      return;
    }
    try {
      const result: OpenAttachmentResult = await this.bridge.calendar.openAttachment({
        eventId: this.eventId(),
        attachmentId: attachment.id,
        isConfirmed,
      });
      if (!result.isOpened && result.risk !== undefined) {
        this.heldBack.set({ attachment, risk: result.risk });
      }
    } catch {
      this.error.set(`${attachment.name} could not be opened. Check the connection and try again.`);
    }
  }

  private async load(eventId: CalendarEventId): Promise<void> {
    try {
      this.attachments.set(await this.bridge.calendar.listAttachments({ eventId }));
    } catch {
      this.attachments.set([]);
    }
  }
}
