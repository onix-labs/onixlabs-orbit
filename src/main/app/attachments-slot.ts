import type { SharedAttachments } from '../files/shared-attachments';

/**
 * Where the notes module puts the store of attached files, for the parts that attach files too
 * (to-dos). Parts read it when they need it, not when they start, since they may start first.
 * Reading it before it is provided throws.
 */
export class AttachmentsSlot {
  private attachments: SharedAttachments | undefined = undefined;

  public provide(attachments: SharedAttachments): void {
    if (this.attachments !== undefined) {
      throw new Error('The attachment store was already provided.');
    }
    this.attachments = attachments;
  }

  public get(): SharedAttachments {
    if (this.attachments === undefined) {
      throw new Error('No module has provided the attachment store yet.');
    }
    return this.attachments;
  }
}
