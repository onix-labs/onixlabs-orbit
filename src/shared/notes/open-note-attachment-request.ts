import type { AttachmentId } from './attachment-id';

/**
 * Opens a note's attachment in its default app; `isConfirmed` once the user has agreed to a risk
 * the first try named.
 */
export interface OpenNoteAttachmentRequest {
  readonly id: AttachmentId;
  readonly isConfirmed: boolean;
}
