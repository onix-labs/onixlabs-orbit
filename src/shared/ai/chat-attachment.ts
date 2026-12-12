import type { AttachmentKind } from './attachment-kind';

/**
 * An item attached to one of the user's messages, kept with it so every later call reads it the
 * same way.
 */
export interface ChatAttachment {
  readonly kind: AttachmentKind;
  /** What the chip shows. */
  readonly title: string;
  /**
   * What the model reads: the item as its part's read action answers it, fenced as untrusted when
   * it comes from outside Orbit.
   */
  readonly content: string;
}
