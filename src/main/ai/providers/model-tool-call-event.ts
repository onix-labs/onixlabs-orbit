import type { ChatToolCall } from '@shared/ai/chat-tool-call';

import type { ModelStreamEventKind } from './model-stream-event-kind';

/**
 * A complete tool call. Sent once the call's input has fully arrived; the name is already the
 * action's (`mail.read-message`), not the wire name.
 */
export interface ModelToolCallEvent {
  readonly kind: ModelStreamEventKind.ToolCall;
  readonly call: ChatToolCall;
}
