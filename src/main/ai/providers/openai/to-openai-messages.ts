import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatFile } from '@shared/ai/chat-file';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';

import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { toWireToolName } from '../to-wire-tool-name';

type WireMessage = Readonly<Record<string, unknown>>;

const replaySchema: ZodType<WireMessage> = z.record(z.string(), z.unknown());

// An answer that carried the service's own data (Gemini's thought signatures) goes back exactly as
// it came, or Gemini refuses the next request.
function replayed(message: ChatMessage): WireMessage | undefined {
  if (message.replay?.kind !== AiProviderKind.OpenAiCompatible) {
    return undefined;
  }
  try {
    const parsed: ZodSafeParseResult<WireMessage> = replaySchema.safeParse(JSON.parse(message.replay.content));
    return parsed.success && parsed.data['role'] === 'assistant' ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

// Plain text unless the message carries pictures, so services that take only a string still work.
function userContent(message: ChatMessage): string | ReadonlyArray<WireMessage> {
  const images: ReadonlyArray<ChatFile> = (message.files ?? []).filter(
    (file: ChatFile): boolean => file.kind === ChatFileKind.Image,
  );
  if (images.length === 0) {
    return message.text;
  }
  return [
    { type: 'text', text: message.text },
    ...images.map((file: ChatFile): WireMessage => ({
      type: 'image_url',
      image_url: { url: `data:${file.mediaType};base64,${file.content}` },
    })),
  ];
}

function messagesOf(message: ChatMessage): ReadonlyArray<WireMessage> {
  switch (message.role) {
    case ChatRole.User:
      return [{ role: 'user', content: userContent(message) }];
    case ChatRole.Assistant: {
      const replay: WireMessage | undefined = replayed(message);
      if (replay !== undefined) {
        return [replay];
      }
      if (message.toolCalls.length === 0) {
        return message.text === '' ? [] : [{ role: 'assistant', content: message.text }];
      }
      return [
        {
          role: 'assistant',
          content: message.text === '' ? null : message.text,
          tool_calls: message.toolCalls.map((call: ChatToolCall): WireMessage => ({
            id: call.id,
            type: 'function',
            function: { name: toWireToolName(call.name), arguments: JSON.stringify(call.input) },
          })),
        },
      ];
    }
    case ChatRole.Tool:
      return message.toolResults.map((result: ChatToolResult): WireMessage => ({
        role: 'tool',
        tool_call_id: result.callId,
        content: result.content,
      }));
  }
}

/**
 * Turns a conversation into Chat Completions messages, with the system prompt first.
 * @param system The system prompt.
 * @param messages The conversation.
 * @returns Returns the API's messages.
 */
export function toOpenAiMessages(system: string, messages: ReadonlyArray<ChatMessage>): ReadonlyArray<WireMessage> {
  return [{ role: 'system', content: system }, ...messages.flatMap(messagesOf)];
}
