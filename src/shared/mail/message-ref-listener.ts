import type { MessageRef } from './message-ref';

/**
 * Receives a message to open.
 */
export type MessageRefListener = (ref: MessageRef) => void;
