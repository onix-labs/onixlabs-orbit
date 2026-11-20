import type { AiConnectionId } from './ai-connection-id';

/**
 * Edits a connection. An `apiKey` of `undefined` keeps the key there is.
 */
export interface UpdateConnectionRequest {
  readonly id: AiConnectionId;
  readonly label: string;
  readonly baseUrl: string;
  readonly apiKey: string | undefined;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
}
