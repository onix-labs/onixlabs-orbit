import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { CloseButton } from '@pebble/components/close-button/close-button';
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { formatBytes } from '@shared/downloads/format-bytes';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import { noteLimits } from '@shared/notes/note-limits';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoId } from '@shared/todos/todo-id';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * The files on the open to-do: attached with the button (the main process shows the file chooser)
 * or by dropping them here; each opens in its default app (anything that could run programs, or
 * isn't what its name says, asks first), can be saved elsewhere, or taken off. Files stay in Orbit,
 * even on a list linked to Microsoft To Do or Apple Reminders.
 */
@Component({
  selector: 'app-todo-attachments',
  imports: [Button, CloseButton, Icon],
  templateUrl: './todo-attachments.html',
  styleUrl: './todo-attachments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-dropping]': 'isDropping()',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'isDropping.set(false)',
    '(drop)': 'onDrop($event)',
  },
})
export class TodoAttachments {
  public readonly todoId: InputSignal<TodoId> = input.required<TodoId>();

  protected readonly files: WritableSignal<ReadonlyArray<TodoAttachment>> = signal<ReadonlyArray<TodoAttachment>>([]);
  protected readonly isDropping: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    destroyRef: DestroyRef,
  ) {
    effect((): void => {
      const todoId: TodoId = this.todoId();
      untracked((): void => {
        this.files.set([]);
        void this.load(todoId);
      });
    });
    // Another window, or an agent, may change the files.
    const unsubscribe: Unsubscribe = this.bridge.todos.onChanged((): void => {
      void this.load(this.todoId());
    });
    destroyRef.onDestroy(unsubscribe);
  }

  protected sizeOf(file: TodoAttachment): string {
    return formatBytes(file.size);
  }

  protected iconOf(file: TodoAttachment): string {
    if (file.mediaType.startsWith('image/')) {
      return 'photo';
    }
    return file.mediaType === 'application/pdf' ? 'file-text' : 'paperclip';
  }

  protected async choose(): Promise<void> {
    const todoId: TodoId = this.todoId();
    try {
      this.show(todoId, await this.bridge.todos.chooseAttachments({ todoId }));
    } catch {
      this.toasts.show('Those files could not be attached. Each must be smaller than 25 MB.', Intent.Danger);
    }
  }

  protected onDragOver(event: DragEvent): void {
    if ([...(event.dataTransfer?.items ?? [])].some((item: DataTransferItem): boolean => item.kind === 'file')) {
      event.preventDefault();
      this.isDropping.set(true);
    }
  }

  protected async onDrop(event: DragEvent): Promise<void> {
    this.isDropping.set(false);
    const dropped: ReadonlyArray<File> = [...(event.dataTransfer?.files ?? [])];
    if (dropped.length === 0) {
      return;
    }
    event.preventDefault();
    await this.attach(dropped);
  }

  protected async open(file: TodoAttachment): Promise<void> {
    const todoId: TodoId = this.todoId();
    try {
      const first: OpenNoteAttachmentResult = await this.bridge.todos.openAttachment({
        todoId,
        attachmentId: file.id,
        isConfirmed: false,
      });
      if (first.isOpened) {
        return;
      }
      const isSure: boolean = await this.confirm.ask({
        heading: `Open “${file.fileName}”?`,
        message:
          first.risk === NoteAttachmentRisk.Mismatch
            ? 'This file isn’t the kind of file its name says. Open it only if you trust where it came from.'
            : 'This kind of file can run programs or install software on your Mac. Open it only if you trust where it came from.',
        confirmLabel: 'Open',
        destructive: true,
      });
      if (isSure) {
        await this.bridge.todos.openAttachment({ todoId, attachmentId: file.id, isConfirmed: true });
      }
    } catch {
      this.toasts.show('That file could not be opened.', Intent.Danger);
    }
  }

  protected async saveAs(file: TodoAttachment): Promise<void> {
    try {
      if (await this.bridge.todos.saveAttachmentAs({ todoId: this.todoId(), attachmentId: file.id })) {
        this.toasts.show(`Saved “${file.fileName}”.`, Intent.Success);
      }
    } catch {
      this.toasts.show('That file could not be saved.', Intent.Danger);
    }
  }

  protected async remove(file: TodoAttachment): Promise<void> {
    const todoId: TodoId = this.todoId();
    try {
      this.show(todoId, await this.bridge.todos.removeAttachment({ todoId, attachmentId: file.id }));
    } catch {
      this.toasts.show('That file could not be taken off the to-do.', Intent.Danger);
    }
  }

  // One at a time, so a file over the limit is named and the rest still go on.
  private async attach(dropped: ReadonlyArray<File>): Promise<void> {
    const todoId: TodoId = this.todoId();
    for (const file of dropped) {
      if (file.size === 0 || file.size > noteLimits.attachmentBytes) {
        this.toasts.show(
          `“${file.name}” is empty or larger than ${formatBytes(noteLimits.attachmentBytes)}, so it was not attached.`,
          Intent.Warning,
        );
        continue;
      }
      try {
        const bytes: Uint8Array = new Uint8Array(await file.arrayBuffer());
        this.show(
          todoId,
          await this.bridge.todos.addAttachment({ todoId, fileName: file.name === '' ? 'Untitled' : file.name, bytes }),
        );
      } catch {
        this.toasts.show(`“${file.name}” could not be attached.`, Intent.Danger);
      }
    }
  }

  private async load(todoId: TodoId): Promise<void> {
    try {
      this.show(todoId, await this.bridge.todos.listAttachments({ todoId }));
    } catch {
      // The to-do went (deleted elsewhere); the pane closes with it.
      this.show(todoId, []);
    }
  }

  // An answer for a to-do no longer showing is dropped.
  private show(todoId: TodoId, files: ReadonlyArray<TodoAttachment>): void {
    if (todoId === this.todoId()) {
      this.files.set(files);
    }
  }
}
