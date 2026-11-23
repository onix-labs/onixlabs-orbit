import type { AttachmentRequest } from './attachment-request';

/**
 * Opens an attachment in its default app; a risky one only once the user has confirmed it.
 */
export interface OpenAttachmentRequest {
  readonly attachment: AttachmentRequest;
  readonly isConfirmed: boolean;
}
