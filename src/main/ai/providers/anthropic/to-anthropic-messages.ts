import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatFile } from '@shared/ai/chat-file';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { toWireToolName } from '../to-wire-tool-name';

type ContentBlock = Readonly<Record<string, unknown>>;

interface AnthropicMessage {
  readonly role: string;
  readonly content: ReadonlyArray<ContentBlock>;
}

function isImage(file: ChatFile): boolean {
  return file.kind === ChatFileKind.Image;
}

const replaySchema: ZodType<ReadonlyArray<ContentBlock>> = z.array(z.record(z.string(), z.unknown()));

function assistantContent(message: ChatMessage): ReadonlyArray<ContentBlock> {
  // An Anthropic answer goes back exactly as it came: its thinking blocks are signed against the
  // conversation, and changing or dropping them breaks the next turn.
  if (message.replay?.kind === AiProviderKind.Anthropic) {
    try {
      const replay: ZodSafeParseResult<ReadonlyArray<ContentBlock>> = replaySchema.safeParse(
        JSON.parse(message.replay.content),
      );
      if (replay.success && replay.data.length > 0) {
        return replay.data;
      }
    } catch {
      // Fall through to rebuilding the message from its parts.
    }
  }
  const text: ReadonlyArray<ContentBlock> = message.text === '' ? [] : [{ type: 'text', text: message.text }];
  return [
    ...text,
    ...message.toolCalls.map((call: ChatToolCall): ContentBlock => ({
      type: 'tool_use',
      id: call.id,
      name: toWireToolName(call.name),
      input: call.input,
    })),
  ];
}

function contentOf(message: ChatMessage): AnthropicMessage {
  switch (message.role) {
    case ChatRole.User:
      // Pictures go before the words, as Anthropic advises.
      return {
        role: 'user',
        content: [
          ...(message.files ?? []).filter(isImage).map((file: ChatFile): ContentBlock => ({
            type: 'image',
            source: { type: 'base64', media_type: file.mediaType, data: file.content },
          })),
          { type: 'text', text: message.text },
        ],
      };
    case ChatRole.Assistant:
      return { role: 'assistant', content: assistantContent(message) };
    case ChatRole.Tool:
      return {
        role: 'user',
        content: message.toolResults.map((result: ChatToolResult): ContentBlock => ({
          type: 'tool_result',
          tool_use_id: result.callId,
          content: result.content,
          is_error: result.status !== ToolCallStatus.Succeeded,
        })),
      };
  }
}

/**
 * Turns a conversation into Messages API messages. Tool results travel as a user message, and
 * neighbouring messages from the same side are merged so the turns alternate.
 * @param messages The conversation.
 * @returns Returns the API's messages.
 */
export function toAnthropicMessages(messages: ReadonlyArray<ChatMessage>): ReadonlyArray<AnthropicMessage> {
  const result: Array<AnthropicMessage> = [];
  for (const message of messages) {
    const next: AnthropicMessage = contentOf(message);
    if (next.content.length === 0) {
      continue;
    }
    const last: AnthropicMessage | undefined = result.at(-1);
    if (last?.role === next.role) {
      result[result.length - 1] = { role: last.role, content: [...last.content, ...next.content] };
    } else {
      result.push(next);
    }
  }
  return result;
}
