import type { AgentEventKind } from './agent-event-kind';
import type { ChatToolCall } from './chat-tool-call';
import type { ChatToolResult } from './chat-tool-result';
import type { ConversationId } from './conversation-id';
import type { RunFinishReason } from './run-finish-reason';

/**
 * Something that happened while an agent ran, streamed to every window. `text` is the answer's
 * next piece for `Text`, and what went wrong for a failed `RunFinished`.
 */
export interface AgentEvent {
  readonly conversationId: ConversationId;
  readonly kind: AgentEventKind;
  readonly text: string;
  readonly toolCall: ChatToolCall | undefined;
  readonly toolResult: ChatToolResult | undefined;
  readonly finish: RunFinishReason | undefined;
}
