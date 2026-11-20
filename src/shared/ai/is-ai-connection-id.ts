import type { AiConnectionId } from './ai-connection-id';

const shape: RegExp = /^conn-[A-Za-z0-9-]{1,64}$/;

/**
 * Checks that a value has the shape of an AI connection's id (`conn-` and a unique suffix).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isAiConnectionId(value: unknown): value is AiConnectionId {
  return typeof value === 'string' && shape.test(value);
}
