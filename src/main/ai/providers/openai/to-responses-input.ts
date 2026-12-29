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

type InputItem = Readonly<Record<string, unknown>>;

const replaySchema: ZodType<ReadonlyArray<InputItem>> = z.array(z.record(z.string(), z.unknown())).min(1);

// An answer from the Responses API goes back as the output items it was, so reasoning stays with
// its tool calls.
function replayed(message: ChatMessage): ReadonlyArray<InputItem> | undefined {
  if (message.replay?.kind !== AiProviderKind.OpenAiCompatible) {
    return undefined;
  }
  try {
    const parsed: ZodSafeParseResult<ReadonlyArray<InputItem>> = replaySchema.safeParse(
      JSON.parse(message.replay.content),
    );
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

// Plain text unless the message carries pictures, which go as input_image parts beside the words.
function userContent(message: ChatMessage): string | ReadonlyArray<InputItem> {
  const images: ReadonlyArray<ChatFile> = (message.files ?? []).filter(
    (file: ChatFile): boolean => file.kind === ChatFileKind.Image,
  );
  if (images.length === 0) {
    return message.text;
  }
  return [
    { type: 'input_text', text: message.text },
    ...images.map((file: ChatFile): InputItem => ({
      type: 'input_image',
      image_url: `data:${file.mediaType};base64,${file.content}`,
    })),
  ];
}

function itemsOf(message: ChatMessage): ReadonlyArray<InputItem> {
  switch (message.role) {
    case ChatRole.User:
      return [{ role: 'user', content: userContent(message) }];
    case ChatRole.Assistant: {
      const replay: ReadonlyArray<InputItem> | undefined = replayed(message);
      if (replay !== undefined) {
        return replay;
      }
      return [
        ...(message.text === '' ? [] : [{ role: 'assistant', content: message.text }]),
        ...message.toolCalls.map((call: ChatToolCall): InputItem => ({
          type: 'function_call',
          call_id: call.id,
          name: toWireToolName(call.name),
          arguments: JSON.stringify(call.input),
        })),
      ];
    }
    case ChatRole.Tool:
      return message.toolResults.map((result: ChatToolResult): InputItem => ({
        type: 'function_call_output',
        call_id: result.callId,
        output: result.content,
      }));
  }
}

/**
 * Turns a conversation into Responses API input items: user and assistant messages,
 * `function_call` items for the calls made and `function_call_output` items for their results.
 * @param messages The conversation.
 * @returns Returns the items.
 */
export function toResponsesInput(messages: ReadonlyArray<ChatMessage>): ReadonlyArray<InputItem> {
  return messages.flatMap(itemsOf);
}
