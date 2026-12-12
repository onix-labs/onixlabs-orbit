import type { ChatMessage } from '@shared/ai/chat-message';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';

import { estimateTokens } from './estimate-tokens';

/**
 * A cautious guess at how many tokens a message takes when sent: its text, its tool calls and
 * results, or the provider's own copy of the answer where that is replayed instead.
 * @param message The message.
 * @returns Returns the estimate.
 */
export function estimateMessageTokens(message: ChatMessage): number {
  const calls: number = message.toolCalls.reduce(
    (sum: number, call: ChatToolCall): number => sum + estimateTokens(call.name + JSON.stringify(call.input)),
    0,
  );
  const results: number = message.toolResults.reduce(
    (sum: number, result: ChatToolResult): number => sum + estimateTokens(result.content),
    0,
  );
  const replay: number = message.replay === undefined ? 0 : estimateTokens(message.replay.content);
  return Math.max(estimateTokens(message.text) + calls, replay) + results;
}
