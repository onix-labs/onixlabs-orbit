import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import type { NotePictures } from '../editing/note-pictures';
import { isPictureAttachment } from './is-picture-attachment';

const reference: RegExp = /attachment:([0-9a-f]{64}\.[a-z0-9]{1,10})/g;

/**
 * What the notes' attachments look like in the preview and the editor, fetched once each from the
 * main process: pictures as `data:` addresses, and other files' names and sizes for their chips.
 * Both render with whatever has arrived and render again as the rest come in.
 */
@Injectable()
export class AttachmentImages {
  public readonly urls: Signal<ReadonlyMap<AttachmentId, string>>;
  public readonly files: Signal<ReadonlyMap<AttachmentId, Attachment>>;
  /** The pictures for the editor: those that have arrived, and those the main process does not have. */
  public readonly pictures: Signal<NotePictures>;

  private readonly loaded: WritableSignal<ReadonlyMap<AttachmentId, string>> = signal<
    ReadonlyMap<AttachmentId, string>
  >(new Map<AttachmentId, string>());
  private readonly described: WritableSignal<ReadonlyMap<AttachmentId, Attachment>> = signal<
    ReadonlyMap<AttachmentId, Attachment>
  >(new Map<AttachmentId, Attachment>());
  private readonly absent: WritableSignal<ReadonlySet<AttachmentId>> = signal<ReadonlySet<AttachmentId>>(
    new Set<AttachmentId>(),
  );
  private readonly requested: Set<AttachmentId> = new Set<AttachmentId>();

  public constructor(private readonly bridge: OrbitBridge) {
    this.urls = this.loaded.asReadonly();
    this.files = this.described.asReadonly();
    this.pictures = computed<NotePictures>((): NotePictures => ({ urls: this.loaded(), missing: this.absent() }));
  }

  /** Fetches every attachment a note refers to that has not been fetched yet. */
  public async loadFor(body: string): Promise<void> {
    const missing: Array<AttachmentId> = [];
    for (const match of body.matchAll(reference)) {
      const id: string | undefined = match[1];
      if (isAttachmentId(id) && !this.requested.has(id)) {
        this.requested.add(id);
        missing.push(id);
      }
    }
    for (const id of missing) {
      if (isPictureAttachment(id)) {
        const data: AttachmentData | undefined = await this.bridge.notes.readAttachment({ id });
        if (data !== undefined) {
          this.remember(id, data.dataUrl);
        } else {
          this.absent.update(
            (ids: ReadonlySet<AttachmentId>): ReadonlySet<AttachmentId> => new Set<AttachmentId>([...ids, id]),
          );
        }
      } else {
        const file: Attachment | undefined = await this.bridge.notes.getAttachment({ id });
        if (file !== undefined) {
          this.described.update(
            (files: ReadonlyMap<AttachmentId, Attachment>): ReadonlyMap<AttachmentId, Attachment> =>
              new Map<AttachmentId, Attachment>([...files, [id, file]]),
          );
        }
      }
    }
  }

  public remember(id: AttachmentId, dataUrl: string): void {
    this.requested.add(id);
    this.loaded.update(
      (urls: ReadonlyMap<AttachmentId, string>): ReadonlyMap<AttachmentId, string> =>
        new Map<AttachmentId, string>([...urls, [id, dataUrl]]),
    );
    if (this.absent().has(id)) {
      this.absent.update(
        (ids: ReadonlySet<AttachmentId>): ReadonlySet<AttachmentId> =>
          new Set<AttachmentId>([...ids].filter((each: AttachmentId): boolean => each !== id)),
      );
    }
  }
}
