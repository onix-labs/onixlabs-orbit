import type { AiProviderKind } from './ai-provider-kind';

/**
 * An assistant message exactly as the provider sent it, as JSON, so it can be sent back
 * unchanged. Anthropic's thinking blocks are only valid when replayed as they came.
 */
export interface ChatReplay {
  readonly kind: AiProviderKind;
  readonly content: string;
}
