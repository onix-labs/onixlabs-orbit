import type { AttachmentId } from './attachment-id';

/**
 * A file stored with Orbit's notes: a picture (`![alt](attachment:<id>)` in Markdown) or any other
 * file (`[name](attachment:<id>)`). Its media type is what Orbit found in its bytes.
 */
export interface Attachment {
  readonly id: AttachmentId;
  readonly fileName: string;
  readonly mediaType: string;
  readonly size: number;
}
