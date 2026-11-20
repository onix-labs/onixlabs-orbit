import type { MessageRef } from './message-ref';

/**
 * A request to mark a message read or unread.
 */
export interface MarkReadRequest extends MessageRef {
  readonly isRead: boolean;
}
