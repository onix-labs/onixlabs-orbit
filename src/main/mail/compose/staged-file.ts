import type { OutgoingAttachment } from './outgoing-attachment';

/**
 * A file waiting in {@link AttachmentStaging}, with when it was added.
 */
export interface StagedFile extends OutgoingAttachment {
  readonly stagedAt: number;
}
