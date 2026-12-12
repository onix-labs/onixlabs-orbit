import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

const reference: RegExp = /attachment:([0-9a-f]{64}\.[a-z0-9]{1,10})/g;
const picture: RegExp = /\.(png|jpg|jpeg|gif|webp|svg|avif|bmp)$/;

/**
 * What the notes' attachments look like in the preview, fetched once each from the main process:
 * pictures as `data:` addresses, and other files' names and sizes for their chips. The preview
 * renders with whatever has arrived and renders again as the rest come in.
 */
@Injectable()
export class AttachmentImages {
  public readonly urls: Signal<ReadonlyMap<AttachmentId, string>>;
  public readonly files: Signal<ReadonlyMap<AttachmentId, Attachment>>;

  private readonly loaded: WritableSignal<ReadonlyMap<AttachmentId, string>> = signal<
    ReadonlyMap<AttachmentId, string>
  >(new Map<AttachmentId, string>());
  private readonly described: WritableSignal<ReadonlyMap<AttachmentId, Attachment>> = signal<
    ReadonlyMap<AttachmentId, Attachment>
  >(new Map<AttachmentId, Attachment>());
  private readonly requested: Set<AttachmentId> = new Set<AttachmentId>();

  public constructor(private readonly bridge: OrbitBridge) {
    this.urls = this.loaded.asReadonly();
    this.files = this.described.asReadonly();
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
      if (picture.test(id)) {
        const data: AttachmentData | undefined = await this.bridge.notes.readAttachment({ id });
        if (data !== undefined) {
          this.remember(id, data.dataUrl);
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
  }
}
