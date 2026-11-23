import type { StagedAttachmentId } from './staged-attachment-id';

/**
 * A file the user added to a message, as the main process keeps it until the message is sent.
 */
export interface StagedAttachment {
  readonly id: StagedAttachmentId;
  /** The name it goes with, made safe. */
  readonly name: string;
  readonly contentType: string;
  /** In bytes. */
  readonly size: number;
}
