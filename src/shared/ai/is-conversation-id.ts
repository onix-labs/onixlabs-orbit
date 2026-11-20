import type { ConversationId } from './conversation-id';

const shape: RegExp = /^conv-[A-Za-z0-9-]{1,64}$/;

/**
 * Checks that a value has the shape of a conversation with an agent's id (`conv-` and a unique suffix).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isConversationId(value: unknown): value is ConversationId {
  return typeof value === 'string' && shape.test(value);
}
