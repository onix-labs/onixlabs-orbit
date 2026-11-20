import type { AiPreset } from './ai-preset';

/**
 * Adds a connection. The key goes straight to the main process and is never sent back.
 */
export interface AddConnectionRequest {
  readonly preset: AiPreset;
  readonly label: string;
  readonly baseUrl: string;
  readonly apiKey: string | undefined;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
}
