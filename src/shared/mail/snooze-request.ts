import type { MessageRef } from './message-ref';

/**
 * Hides a message from the inbox until a time, when it comes back unread.
 */
export interface SnoozeRequest extends MessageRef {
  /** ISO 8601. */
  readonly until: string;
}
