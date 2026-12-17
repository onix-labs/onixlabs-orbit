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
  untracked,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { Intent } from '@pebble/core/intent';
import type { ChosenEventFiles } from '@shared/calendar/files/chosen-event-files';
import { largestEventUpload } from '@shared/calendar/files/largest-event-upload';
import { largestStagedChunk } from '@shared/calendar/files/largest-staged-chunk';
import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EventAttachmentRisk } from '@shared/calendar/models/event-attachment-risk';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { iconOfFile } from './icon-of-file';
import { sizeOfFile } from './size-of-file';

/** What the list says about an attachment that didn't open. */
interface HeldBack {
  readonly attachment: EventAttachment;
  readonly risk: EventAttachmentRisk;
}

/** The most files an event window adds at once. */
const mostPending: number = 20;

/**
 * The files attached to an event, each opened safely on request: a PDF in Orbit's PDF window, a
 * link to Drive or iCloud in the browser, and anything whose content doesn't match its name only
 * once the user agrees. Programs and scripts are never opened; any file can be saved as a copy
 * marked as downloaded. On an Outlook event the user can add files (chosen or dropped) and remove
 * them; both happen when the event is saved.
 */
@Component({
  selector: 'app-event-attachments',
  imports: [Button, Icon, Notice, Tooltip],
  templateUrl: './event-attachments.html',
  styleUrl: './event-attachments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-dropping]': 'isDropping()',
    '(dragover)': 'dragOver($event)',
    '(dragleave)': 'isDropping.set(false)',
    '(drop)': 'drop($event)',
  },
})
export class EventAttachments {
  /** The event, once it exists; a new event has no files yet. */
  public readonly eventId: InputSignal<CalendarEventId | undefined> = input<CalendarEventId | undefined>(undefined);
  /** Whether files can be added and removed here (an Outlook event the user may change). */
  public readonly canChange: InputSignal<boolean> = input<boolean>(false);
  /** Why files can't be added, shown on a disabled Add files button; `undefined` hides the button. */
  public readonly cannotAddReason: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** Files added here, sent when the event is saved. */
  public readonly pending: ModelSignal<ReadonlyArray<StagedEventFile>> = model<ReadonlyArray<StagedEventFile>>([]);
  /** The event's files the user removed, taken off when the event is saved. */
  public readonly removed: ModelSignal<ReadonlyArray<EventAttachment>> = model<ReadonlyArray<EventAttachment>>([]);

  protected readonly attachments: WritableSignal<ReadonlyArray<EventAttachment>> = signal<
    ReadonlyArray<EventAttachment>
  >([]);
  protected readonly heldBack: WritableSignal<HeldBack | undefined> = signal<HeldBack | undefined>(undefined);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly isDropping: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isAdding: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly hasAny: Signal<boolean> = computed<boolean>(
    (): boolean => this.attachments().length > 0 || this.pending().length > 0,
  );
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly risks: typeof EventAttachmentRisk = EventAttachmentRisk;
  protected readonly largestMegabytes: number = largestEventUpload / (1024 * 1024);

  public constructor(private readonly bridge: OrbitBridge) {
    effect((): void => {
      const eventId: CalendarEventId | undefined = this.eventId();
      untracked((): void => {
        if (eventId !== undefined) {
          void this.load(eventId);
        }
      });
    });
  }

  protected sizeOf(size: number): string {
    return sizeOfFile(size);
  }

  protected iconOf(attachment: EventAttachment | StagedEventFile): string {
    return 'url' in attachment && attachment.url !== undefined ? 'link' : iconOfFile(attachment.name);
  }

  protected isRemoved(attachment: EventAttachment): boolean {
    return this.removed().some((item: EventAttachment): boolean => item.id === attachment.id);
  }

  protected async open(attachment: EventAttachment, isConfirmed: boolean = false): Promise<void> {
    const eventId: CalendarEventId | undefined = this.eventId();
    this.heldBack.set(undefined);
    this.error.set(undefined);
    if (attachment.url !== undefined) {
      await this.bridge.app.openExternal({ url: attachment.url });
      return;
    }
    if (eventId === undefined) {
      return;
    }
    try {
      const result: OpenAttachmentResult = await this.bridge.calendar.openAttachment({
        eventId,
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

  protected async saveCopy(attachment: EventAttachment): Promise<void> {
    const eventId: CalendarEventId | undefined = this.eventId();
    if (eventId === undefined) {
      return;
    }
    this.heldBack.set(undefined);
    this.error.set(undefined);
    try {
      const result: SaveAttachmentResult = await this.bridge.calendar.saveAttachment({
        eventId,
        attachmentId: attachment.id,
      });
      if (result.isTooLarge === true) {
        this.heldBack.set({ attachment, risk: EventAttachmentRisk.TooLarge });
      }
    } catch {
      this.error.set(`${attachment.name} could not be saved. Check the connection and try again.`);
    }
  }

  protected remove(attachment: EventAttachment): void {
    this.removed.update((items: ReadonlyArray<EventAttachment>): ReadonlyArray<EventAttachment> => [
      ...items,
      attachment,
    ]);
  }

  protected keep(attachment: EventAttachment): void {
    this.removed.update((items: ReadonlyArray<EventAttachment>): ReadonlyArray<EventAttachment> =>
      items.filter((item: EventAttachment): boolean => item.id !== attachment.id),
    );
  }

  protected async removePending(file: StagedEventFile): Promise<void> {
    this.pending.update((items: ReadonlyArray<StagedEventFile>): ReadonlyArray<StagedEventFile> =>
      items.filter((item: StagedEventFile): boolean => item.id !== file.id),
    );
    await this.release(file);
  }

  protected async choose(): Promise<void> {
    if (!this.canChange() || this.isAdding()) {
      return;
    }
    this.error.set(undefined);
    this.isAdding.set(true);
    try {
      const chosen: ChosenEventFiles = await this.bridge.calendar.chooseEventFiles();
      const room: number = Math.max(0, mostPending - this.pending().length);
      const extra: ReadonlyArray<StagedEventFile> = chosen.files.slice(room);
      this.addPending(chosen.files.slice(0, room));
      for (const file of extra) {
        await this.release(file);
      }
      const refused: ReadonlyArray<string> = [
        ...chosen.refused,
        ...extra.map((file: StagedEventFile): string => file.name),
      ];
      if (refused.length > 0) {
        this.refuse(refused);
      }
    } catch {
      this.error.set('The files could not be added. Try again.');
    } finally {
      this.isAdding.set(false);
    }
  }

  protected dragOver(event: DragEvent): void {
    if (!this.canChange() || event.dataTransfer?.types.includes('Files') !== true) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    this.isDropping.set(true);
  }

  protected async drop(event: DragEvent): Promise<void> {
    this.isDropping.set(false);
    if (!this.canChange() || event.dataTransfer === null) {
      return;
    }
    event.preventDefault();
    const files: ReadonlyArray<File> = Array.from(event.dataTransfer.files);
    if (files.length === 0) {
      return;
    }
    this.error.set(undefined);
    this.isAdding.set(true);
    const refused: Array<string> = [];
    try {
      for (const file of files) {
        if (this.pending().length >= mostPending) {
          refused.push(file.name);
          continue;
        }
        const staged: StagedEventFile | undefined = await this.stageDropped(file);
        if (staged === undefined) {
          refused.push(file.name);
        } else {
          this.addPending([staged]);
        }
      }
    } finally {
      this.isAdding.set(false);
    }
    if (refused.length > 0) {
      this.refuse(refused);
    }
  }

  /** Hands a dropped file over a piece at a time, so a large one is never read whole here. */
  private async stageDropped(file: File): Promise<StagedEventFile | undefined> {
    if (file.size === 0 || file.size > largestEventUpload) {
      return undefined;
    }
    let staged: StagedEventFile | undefined;
    try {
      staged = await this.bridge.calendar.stageDroppedFile({
        name: file.name,
        contentType: file.type,
        size: file.size,
      });
      for (let offset: number = 0; offset < file.size; offset += largestStagedChunk) {
        const piece: ArrayBuffer = await file.slice(offset, offset + largestStagedChunk).arrayBuffer();
        await this.bridge.calendar.appendStagedFile({ id: staged.id, bytes: new Uint8Array(piece) });
      }
      return staged;
    } catch {
      if (staged !== undefined) {
        await this.release(staged);
      }
      return undefined;
    }
  }

  private async release(file: StagedEventFile): Promise<void> {
    try {
      await this.bridge.calendar.releaseStagedFiles({ ids: [file.id] });
    } catch {
      // The main process lets go of it within a day anyway.
    }
  }

  private refuse(names: ReadonlyArray<string>): void {
    this.error.set(
      `${names.join(', ')} can’t be added: a file must not be empty or larger than ${String(this.largestMegabytes)} MB, and an event takes ${String(mostPending)} new files at a time.`,
    );
  }

  private addPending(files: ReadonlyArray<StagedEventFile>): void {
    this.pending.update((items: ReadonlyArray<StagedEventFile>): ReadonlyArray<StagedEventFile> => [
      ...items,
      ...files,
    ]);
  }

  private async load(eventId: CalendarEventId): Promise<void> {
    try {
      this.attachments.set(await this.bridge.calendar.listAttachments({ eventId }));
    } catch {
      this.attachments.set([]);
    }
  }
}
