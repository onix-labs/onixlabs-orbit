import type { AiConnectionId } from './ai-connection-id';
import type { AiPreset } from './ai-preset';
import type { AiProviderKind } from './ai-provider-kind';

/**
 * One AI service the user connected. Its key stays in the main process; a window only learns
 * whether there is one.
 */
export interface AiConnection {
  readonly id: AiConnectionId;
  readonly preset: AiPreset;
  readonly kind: AiProviderKind;
  readonly label: string;
  readonly baseUrl: string;
  readonly models: ReadonlyArray<string>;
  readonly defaultModel: string;
  readonly needsKey: boolean;
  readonly hasKey: boolean;
}
