/* eslint-disable @typescript-eslint/naming-convention -- The interfaces here mirror the provider's snake_case wire format. */
import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { fromWireToolName } from '../from-wire-tool-name';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { parseToolInput } from '../parse-tool-input';
import { ProviderError } from '../provider-error';
import type { ServerSentEvent } from '../server-sent-event';

type ContentBlock = Readonly<Record<string, unknown>>;

interface EventType {
  readonly type: string;
}

interface StartUsage {
  readonly input_tokens: number;
  readonly cache_creation_input_tokens?: number | null | undefined;
  readonly cache_read_input_tokens?: number | null | undefined;
}

interface StartMessage {
  readonly usage: StartUsage;
}

interface MessageStart {
  readonly message: StartMessage;
}

interface StartedBlock {
  readonly type: string;
  readonly text?: string | undefined;
  readonly thinking?: string | undefined;
  readonly signature?: string | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
}

interface BlockStart {
  readonly index: number;
  readonly content_block: StartedBlock;
}

interface Delta {
  readonly type: string;
  readonly text?: string | undefined;
  readonly thinking?: string | undefined;
  readonly signature?: string | undefined;
  readonly partial_json?: string | undefined;
}

interface BlockDelta {
  readonly index: number;
  readonly delta: Delta;
}

interface BlockStop {
  readonly index: number;
}

interface StopDelta {
  readonly stop_reason?: string | null | undefined;
}

interface DeltaUsage {
  readonly output_tokens: number;
}

interface MessageDelta {
  readonly delta: StopDelta;
  readonly usage?: DeltaUsage | undefined;
}

interface ErrorDetail {
  readonly message: string;
}

interface ErrorEvent {
  readonly error: ErrorDetail;
}

interface OpenBlock {
  readonly raw: ContentBlock;
  readonly type: string;
  text: string;
  signature: string;
  json: string;
}

const eventTypeSchema: ZodType<EventType> = z.looseObject({ type: z.string() });
const messageStartSchema: ZodType<MessageStart> = z.looseObject({
  message: z.looseObject({
    usage: z.looseObject({
      input_tokens: z.number(),
      cache_creation_input_tokens: z.number().nullish(),
      cache_read_input_tokens: z.number().nullish(),
    }),
  }),
});
const blockStartSchema: ZodType<BlockStart> = z.looseObject({
  index: z.number(),
  content_block: z.looseObject({
    type: z.string(),
    text: z.string().optional(),
    thinking: z.string().optional(),
    signature: z.string().optional(),
    id: z.string().optional(),
    name: z.string().optional(),
  }),
});
const rawBlockSchema: ZodType<ContentBlock> = z.record(z.string(), z.unknown());
const blockDeltaSchema: ZodType<BlockDelta> = z.looseObject({
  index: z.number(),
  delta: z.looseObject({
    type: z.string(),
    text: z.string().optional(),
    thinking: z.string().optional(),
    signature: z.string().optional(),
    partial_json: z.string().optional(),
  }),
});
const blockStopSchema: ZodType<BlockStop> = z.looseObject({ index: z.number() });
const messageDeltaSchema: ZodType<MessageDelta> = z.looseObject({
  delta: z.looseObject({ stop_reason: z.string().nullish() }),
  usage: z.looseObject({ output_tokens: z.number() }).optional(),
});
const errorEventSchema: ZodType<ErrorEvent> = z.looseObject({ error: z.looseObject({ message: z.string() }) });

const finishReasons: ReadonlyMap<string, ModelFinishReason> = new Map<string, ModelFinishReason>([
  ['end_turn', ModelFinishReason.EndTurn],
  ['tool_use', ModelFinishReason.ToolUse],
  ['max_tokens', ModelFinishReason.MaxTokens],
  ['refusal', ModelFinishReason.Refusal],
]);

function parse<TValue>(schema: ZodType<TValue>, data: unknown): TValue {
  const result: ZodSafeParseResult<TValue> = schema.safeParse(data);
  if (!result.success) {
    throw new ProviderError('Claude sent a stream event Orbit could not read.', undefined);
  }
  return result.data;
}

/**
 * Turns the Messages API's stream events into Orbit's. Text streams as it arrives; tool calls, usage
 * and the message to replay are sent once the message ends, because a server-side fallback can
 * replace the declined part of an answer mid-stream.
 */
export class AnthropicStreamReader {
  private readonly open: Map<number, OpenBlock> = new Map<number, OpenBlock>();
  private content: Array<ContentBlock> = [];
  private calls: Array<ChatToolCall> = [];
  private inputTokens: number = 0;
  private outputTokens: number = 0;
  private stopReason: string | undefined = undefined;
  private finished: boolean = false;

  public get isFinished(): boolean {
    return this.finished;
  }

  public read(event: ServerSentEvent): ReadonlyArray<ModelStreamEvent> {
    let data: unknown;
    try {
      data = JSON.parse(event.data);
    } catch {
      throw new ProviderError('Claude sent a stream event that is not JSON.', undefined);
    }
    switch (parse(eventTypeSchema, data).type) {
      case 'message_start':
        this.start(parse(messageStartSchema, data));
        return [];
      case 'content_block_start':
        this.startBlock(parse(blockStartSchema, data), parse(rawBlockSchema, data));
        return [];
      case 'content_block_delta':
        return this.delta(parse(blockDeltaSchema, data));
      case 'content_block_stop':
        this.stopBlock(parse(blockStopSchema, data));
        return [];
      case 'message_delta':
        this.messageDelta(parse(messageDeltaSchema, data));
        return [];
      case 'message_stop':
        return this.finish();
      case 'error':
        throw new ProviderError(`Claude reported an error: ${parse(errorEventSchema, data).error.message}`, undefined);
      default:
        // `ping`, and event types added after this was written.
        return [];
    }
  }

  private start(event: MessageStart): void {
    const usage: StartUsage = event.message.usage;
    this.inputTokens =
      usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
  }

  private startBlock(event: BlockStart, data: ContentBlock): void {
    const raw: ContentBlock = parse(rawBlockSchema, data['content_block']);
    const block: StartedBlock = event.content_block;
    if (block.type === 'fallback') {
      // A fallback model took over mid-answer: the declined part's thinking and tool calls must
      // not be replayed or run. Its text stays, as the fallback model continues from it.
      this.content = this.content.filter((kept: ContentBlock): boolean => kept['type'] === 'text');
      this.calls = [];
    }
    this.open.set(event.index, {
      raw,
      type: block.type,
      text: block.text ?? block.thinking ?? '',
      signature: block.signature ?? '',
      json: '',
    });
  }

  private delta(event: BlockDelta): ReadonlyArray<ModelStreamEvent> {
    const block: OpenBlock | undefined = this.open.get(event.index);
    if (block === undefined) {
      return [];
    }
    const delta: Delta = event.delta;
    switch (delta.type) {
      case 'text_delta': {
        const text: string = delta.text ?? '';
        block.text += text;
        return text === '' ? [] : [{ kind: ModelStreamEventKind.Text, text }];
      }
      case 'thinking_delta':
        block.text += delta.thinking ?? '';
        return [];
      case 'signature_delta':
        block.signature += delta.signature ?? '';
        return [];
      case 'input_json_delta':
        block.json += delta.partial_json ?? '';
        return [];
      default:
        return [];
    }
  }

  private stopBlock(event: BlockStop): void {
    const block: OpenBlock | undefined = this.open.get(event.index);
    if (block === undefined) {
      return;
    }
    this.open.delete(event.index);
    switch (block.type) {
      case 'text':
        this.content.push({ type: 'text', text: block.text });
        return;
      case 'thinking':
        this.content.push({ type: 'thinking', thinking: block.text, signature: block.signature });
        return;
      case 'tool_use': {
        const id: unknown = block.raw['id'];
        const name: unknown = block.raw['name'];
        if (typeof id !== 'string' || typeof name !== 'string') {
          throw new ProviderError('Claude sent a tool call without an id or a name.', undefined);
        }
        const input: Readonly<Record<string, unknown>> = parseToolInput(block.json);
        this.content.push({ type: 'tool_use', id, name, input });
        this.calls.push({ id, name: fromWireToolName(name), input });
        return;
      }
      default:
        // Redacted thinking, fallback markers and anything newer go back exactly as they came.
        this.content.push(block.raw);
    }
  }

  private messageDelta(event: MessageDelta): void {
    this.stopReason = event.delta.stop_reason ?? this.stopReason;
    this.outputTokens = event.usage?.output_tokens ?? this.outputTokens;
  }

  private finish(): ReadonlyArray<ModelStreamEvent> {
    this.finished = true;
    return [
      ...this.calls.map((call: ChatToolCall): ModelStreamEvent => ({ kind: ModelStreamEventKind.ToolCall, call })),
      {
        kind: ModelStreamEventKind.Usage,
        usage: { inputTokens: this.inputTokens, outputTokens: this.outputTokens, cost: undefined },
      },
      {
        kind: ModelStreamEventKind.Replay,
        replay: { kind: AiProviderKind.Anthropic, content: JSON.stringify(this.content) },
      },
      {
        kind: ModelStreamEventKind.Finish,
        reason: finishReasons.get(this.stopReason ?? '') ?? ModelFinishReason.Other,
      },
    ];
  }
}
