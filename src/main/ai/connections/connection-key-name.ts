import type { AiConnectionId } from '@shared/ai/ai-connection-id';

/**
 * The name a connection's key is kept under in the secret store.
 * @param id The connection.
 * @returns Returns the secret's name.
 */
export function connectionKeyName(id: AiConnectionId): string {
  return `ai:connection:${id}`;
}
