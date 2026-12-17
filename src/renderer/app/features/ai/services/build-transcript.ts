import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';

import type { TranscriptItem } from './transcript-item';
import { TranscriptItemKind } from './transcript-item-kind';

/**
 * Turns a conversation's messages into lines to show: the user's and the agent's words, and each
 * tool call as one line with its result.
 * @param messages The messages.
 * @returns Returns the lines.
 */
export function buildTranscript(messages: ReadonlyArray<ChatMessage>): ReadonlyArray<TranscriptItem> {
  const results: Map<string, ChatToolResult> = new Map<string, ChatToolResult>(
    messages.flatMap((message: ChatMessage): ReadonlyArray<[string, ChatToolResult]> =>
      message.toolResults.map((result: ChatToolResult): [string, ChatToolResult] => [result.callId, result]),
    ),
  );
  return messages.flatMap((message: ChatMessage, index: number): ReadonlyArray<TranscriptItem> => {
    switch (message.role) {
      case ChatRole.User:
        return [
          {
            key: String(index),
            kind: TranscriptItemKind.User,
            text: message.text,
            call: undefined,
            result: undefined,
            messageIndex: index,
            incomplete: false,
            attachment: message.attachment,
            files: message.files,
          },
        ];
      case ChatRole.Assistant:
        return [
          ...(message.text === ''
            ? []
            : [
                {
                  key: `${String(index)}-text`,
                  kind: TranscriptItemKind.Assistant,
                  text: message.text,
                  call: undefined,
                  result: undefined,
                  messageIndex: undefined,
                  incomplete: message.incomplete === true,
                },
              ]),
          ...message.toolCalls.map((call: ChatToolCall): TranscriptItem => ({
            key: `${String(index)}-${call.id}`,
            kind: TranscriptItemKind.Tool,
            text: '',
            call,
            result: results.get(call.id),
            messageIndex: undefined,
            incomplete: false,
          })),
        ];
      case ChatRole.Tool:
        return [];
    }
  });
}
