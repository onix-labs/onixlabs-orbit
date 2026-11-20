import type { AiPreset } from './ai-preset';
import type { AiProviderKind } from './ai-provider-kind';

/**
 * How a preset is set up: its wire format, where it lives, whether it needs a key, and the models
 * to offer before discovery has run.
 */
export interface AiPresetInfo {
  readonly preset: AiPreset;
  readonly kind: AiProviderKind;
  readonly label: string;
  readonly baseUrl: string;
  readonly needsKey: boolean;
  /** Where the user gets a key, in words. */
  readonly keyHint: string;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
}
