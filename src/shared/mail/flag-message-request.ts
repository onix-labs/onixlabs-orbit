import type { MessageRef } from './message-ref';

/**
 * A request to flag or unflag a message (Gmail calls it a star).
 */
export interface FlagMessageRequest extends MessageRef {
  readonly isFlagged: boolean;
}
