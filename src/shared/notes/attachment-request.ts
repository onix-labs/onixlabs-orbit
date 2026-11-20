import type { AttachmentId } from './attachment-id';

/**
 * A request for one attachment.
 */
export interface AttachmentRequest {
  readonly id: AttachmentId;
}
