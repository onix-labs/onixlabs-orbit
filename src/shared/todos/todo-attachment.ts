import type { AttachmentId } from '../notes/attachment-id';

/**
 * A file attached to a to-do. The file itself is kept once, by its content, in the store notes
 * use too; the to-do keeps the name it was attached under. Files stay in Orbit: a list linked to
 * Microsoft To Do or Apple Reminders never sends them to the service.
 */
export interface TodoAttachment {
  readonly id: AttachmentId;
  readonly fileName: string;
  /** What Orbit found in its bytes. */
  readonly mediaType: string;
  readonly size: number;
  /** When it was attached, as an ISO 8601 instant. */
  readonly addedAt: string;
}
