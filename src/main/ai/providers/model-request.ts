import type { ChatMessage } from '@shared/ai/chat-message';

import type { ModelTool } from './model-tool';

/**
 * One call to a model. The system prompt and the tools stay the same for a whole conversation,
 * so the provider's cache and Anthropic's thinking blocks stay valid.
 */
export interface ModelRequest {
  readonly model: string;
  readonly system: string;
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly tools: ReadonlyArray<ModelTool>;
  /** The longest answer the model may write, when the service reported it. */
  readonly maxOutputTokens?: number | undefined;
}
