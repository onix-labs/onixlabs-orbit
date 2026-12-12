import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';

import { estimateMessageTokens } from './estimate-message-tokens';
import type { ShortenedConversation } from './shortened-conversation';

/** The user's latest turns, kept whole for as long as they fit. */
const keptTurns: number = 2;
const excerptLength: number = 300;
const summaryLength: number = 6000;
const smallestResult: number = 500;
const fenceStart: RegExp = /<<\s*untrusted-data/i;
const cutShort: string = '… (cut short)';

function total(messages: ReadonlyArray<ChatMessage>): number {
  return messages.reduce((sum: number, message: ChatMessage): number => sum + estimateMessageTokens(message), 0);
}

function removedNote(result: ChatToolResult): string {
  return `(This result was removed to keep the conversation within the model’s limit. Run ${result.name} again if you need it.)`;
}

function withoutResults(message: ChatMessage): ChatMessage {
  if (message.toolResults.length === 0) {
    return message;
  }
  return {
    ...message,
    toolResults: message.toolResults.map((result: ChatToolResult): ChatToolResult => ({
      ...result,
      content: removedNote(result),
    })),
  };
}

// Content from outside Orbit is fenced; an excerpt stops before a fence, so it can never carry
// half of one, or unfenced outside text, into the summary.
function excerpt(text: string): string {
  const fence: number = text.search(fenceStart);
  const safe: string = (fence === -1 ? text : text.slice(0, fence)).replace(/\s+/g, ' ').trim();
  return safe.length > excerptLength || fence !== -1 ? `${safe.slice(0, excerptLength)}…` : safe;
}

function summaryLines(message: ChatMessage): ReadonlyArray<string> {
  switch (message.role) {
    case ChatRole.User:
      return [`User: ${excerpt(message.text)}`];
    case ChatRole.Assistant:
      return [
        ...(message.text === '' ? [] : [`You: ${excerpt(message.text)}`]),
        ...(message.toolCalls.length === 0
          ? []
          : [`You used ${message.toolCalls.map((call: ChatToolCall): string => call.name).join(', ')}.`]),
      ];
    case ChatRole.Tool:
      return [];
  }
}

function summaryOf(dropped: ReadonlyArray<ChatMessage>): ChatMessage {
  const lines: Array<string> = dropped.flatMap(summaryLines);
  // The first line says what the conversation began with; the rest keep the latest of what was dropped.
  while (lines.length > 2 && lines.join('\n').length > summaryLength) {
    lines.splice(1, 1);
  }
  return {
    role: ChatRole.User,
    text: `[Orbit shortened the start of this conversation to fit the model’s limit. Excerpts of what was said:]\n${lines.join('\n')}`,
    toolCalls: [],
    toolResults: [],
    replay: undefined,
    at: dropped.at(-1)?.at ?? '',
  };
}

function clipLastResults(messages: ReadonlyArray<ChatMessage>, limit: number): ReadonlyArray<ChatMessage> {
  const last: number = messages.findLastIndex((message: ChatMessage): boolean => message.role === ChatRole.Tool);
  const message: ChatMessage | undefined = messages[last];
  if (message === undefined) {
    return messages;
  }
  const others: number = total(messages) - estimateMessageTokens(message);
  const room: number = Math.max(
    smallestResult,
    Math.floor(((limit - others) * 3) / message.toolResults.length) - cutShort.length,
  );
  const clipped: ChatMessage = {
    ...message,
    toolResults: message.toolResults.map((result: ChatToolResult): ChatToolResult =>
      result.content.length > room ? { ...result, content: `${result.content.slice(0, room)}${cutShort}` } : result,
    ),
  };
  return messages.map((each: ChatMessage, index: number): ChatMessage => (index === last ? clipped : each));
}

/**
 * Shortens a conversation to fit a model's limit before it is sent; the stored conversation keeps
 * everything. Results of old actions go first, since they are the bulk; then whole old turns are
 * folded into a summary of excerpts; then older results within the latest turns; and last, the
 * newest results are cut short. Turns are only ever cut where the user spoke, so every tool call
 * keeps its result.
 * @param messages The whole conversation.
 * @param limit The most tokens the messages may take.
 * @returns Returns the messages to send.
 */
export function shortenConversation(messages: ReadonlyArray<ChatMessage>, limit: number): ShortenedConversation {
  if (total(messages) <= limit) {
    return { messages, isShortened: false };
  }
  const turns: ReadonlyArray<number> = messages.flatMap((message: ChatMessage, index: number): ReadonlyArray<number> =>
    message.role === ChatRole.User ? [index] : [],
  );
  const boundary: number = turns.at(-keptTurns) ?? turns[0] ?? 0;
  const older: ReadonlyArray<ChatMessage> = messages.slice(0, boundary).map(withoutResults);
  const kept: ReadonlyArray<ChatMessage> = messages.slice(boundary);
  const stubbed: ReadonlyArray<ChatMessage> = [...older, ...kept];
  if (total(stubbed) <= limit) {
    return { messages: stubbed, isShortened: true };
  }
  const cuts: ReadonlyArray<number> = [...turns.filter((turn: number): boolean => turn < boundary), boundary].filter(
    (cut: number): boolean => cut > 0,
  );
  for (const cut of cuts) {
    const candidate: ReadonlyArray<ChatMessage> = [summaryOf(messages.slice(0, cut)), ...older.slice(cut), ...kept];
    if (total(candidate) <= limit) {
      return { messages: candidate, isShortened: true };
    }
  }
  const head: ReadonlyArray<ChatMessage> = boundary === 0 ? [] : [summaryOf(messages.slice(0, boundary))];
  const lastTool: number = kept.findLastIndex((message: ChatMessage): boolean => message.role === ChatRole.Tool);
  const trimmed: ReadonlyArray<ChatMessage> = [
    ...head,
    ...kept.map((message: ChatMessage, index: number): ChatMessage =>
      index === lastTool ? message : withoutResults(message),
    ),
  ];
  if (total(trimmed) <= limit) {
    return { messages: trimmed, isShortened: true };
  }
  return { messages: clipLastResults(trimmed, limit), isShortened: true };
}
