import type { AiConnectionId } from './ai-connection-id';

/**
 * Names one connection.
 */
export interface ConnectionRequest {
  readonly id: AiConnectionId;
}
