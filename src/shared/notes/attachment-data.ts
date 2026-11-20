import type { AttachmentId } from './attachment-id';

/**
 * An attachment's bytes as a `data:` address the editor can show under the content security
 * policy (`img-src` allows `data:`), without a new privileged scheme.
 */
export interface AttachmentData {
  readonly id: AttachmentId;
  readonly dataUrl: string;
}
