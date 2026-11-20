import type { AiPreset } from '@shared/ai/ai-preset';

/**
 * What the connection form gives back. `apiKey` is `undefined` when the user typed none.
 */
export interface ConnectionFormValue {
  readonly preset: AiPreset;
  readonly label: string;
  readonly baseUrl: string;
  readonly apiKey: string | undefined;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
}
