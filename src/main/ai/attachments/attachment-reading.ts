import type { ChatAttachment } from '@shared/ai/chat-attachment';

/**
 * An attached item, read and ready to keep with the user's message.
 */
export interface AttachmentReading {
  readonly attachment: ChatAttachment;
  /** Whether it is content from outside Orbit, so the conversation now follows untrusted content. */
  readonly isUntrusted: boolean;
}
