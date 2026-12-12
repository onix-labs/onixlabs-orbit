import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { formatBytes } from '@shared/downloads/format-bytes';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import { noteLimits } from '@shared/notes/note-limits';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { markdownForAttachment } from './markdown-for-attachment';

/**
 * Files attached to notes, beyond pictures pasted in: dropped on the editor or chosen with its
 * button, opened from their chips (a PDF previews in a window of its own; anything that could run
 * programs, or isn't what its name says, asks first, as downloads do), and the room they all take.
 */
@Injectable({ providedIn: 'root' })
export class NoteAttachments {
  public readonly usage: Signal<AttachmentUsage | undefined>;

  private readonly currentUsage: WritableSignal<AttachmentUsage | undefined> = signal<AttachmentUsage | undefined>(
    undefined,
  );

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
  ) {
    this.usage = this.currentUsage.asReadonly();
  }

  public async refreshUsage(): Promise<void> {
    this.currentUsage.set(await this.bridge.notes.getAttachmentUsage());
  }

  /**
   * Keeps files dropped on the editor. One larger than the limit is left out, and says so.
   * @param files The files.
   * @returns Returns the Markdown for each file kept.
   */
  public async attach(files: ReadonlyArray<File>): Promise<ReadonlyArray<string>> {
    const pieces: Array<string> = [];
    for (const file of files) {
      if (file.size === 0 || file.size > noteLimits.attachmentBytes) {
        this.toasts.show(
          `“${file.name}” is empty or larger than ${formatBytes(noteLimits.attachmentBytes)}, so it was not attached.`,
          Intent.Warning,
        );
        continue;
      }
      const bytes: Uint8Array = new Uint8Array(await file.arrayBuffer());
      const attachment: Attachment = await this.bridge.notes.addFileAttachment({
        fileName: file.name === '' ? 'Untitled' : file.name,
        bytes,
      });
      pieces.push(markdownForAttachment(attachment));
    }
    await this.refreshUsage();
    return pieces;
  }

  /**
   * Asks for files in the file chooser and keeps them.
   * @returns Returns the Markdown for each file kept; none when the user cancels.
   */
  public async choose(): Promise<ReadonlyArray<string>> {
    const kept: ReadonlyArray<Attachment> = await this.bridge.notes.chooseAttachments();
    await this.refreshUsage();
    return kept.map((attachment: Attachment): string => markdownForAttachment(attachment));
  }

  /**
   * Opens a file from its chip: a PDF in Orbit's PDF window, anything else in its default app.
   * @param id The attachment.
   */
  public async open(id: AttachmentId): Promise<void> {
    try {
      if (id.endsWith('.pdf') && (await this.bridge.notes.previewAttachment({ id }))) {
        return;
      }
      const first: OpenNoteAttachmentResult = await this.bridge.notes.openAttachment({ id, isConfirmed: false });
      if (first.isOpened) {
        return;
      }
      const name: string = (await this.bridge.notes.getAttachment({ id }))?.fileName ?? 'this file';
      const isSure: boolean = await this.confirm.ask({
        heading: `Open “${name}”?`,
        message:
          first.risk === NoteAttachmentRisk.Mismatch
            ? 'This file isn’t the kind of file its name says. Open it only if you trust where it came from.'
            : 'This kind of file can run programs or install software on your Mac. Open it only if you trust where it came from.',
        confirmLabel: 'Open',
        destructive: true,
      });
      if (isSure) {
        await this.bridge.notes.openAttachment({ id, isConfirmed: true });
      }
    } catch {
      this.toasts.show('That file could not be opened.', Intent.Danger);
    }
  }
}
