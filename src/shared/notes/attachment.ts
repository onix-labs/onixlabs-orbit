import type { AttachmentId } from './attachment-id';

/**
 * An image stored with Orbit's notes. A note refers to it as `attachment:<id>` in Markdown.
 */
export interface Attachment {
  readonly id: AttachmentId;
  readonly fileName: string;
  readonly mediaType: string;
  readonly size: number;
}
