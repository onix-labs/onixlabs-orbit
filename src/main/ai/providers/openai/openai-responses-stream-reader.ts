/* eslint-disable @typescript-eslint/naming-convention -- The interfaces here mirror the provider's snake_case wire format. */
import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { fromWireToolName } from '../from-wire-tool-name';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import type { ModelUsage } from '../model-usage';
import { parseToolInput } from '../parse-tool-input';
import { ProviderError } from '../provider-error';

type OutputItem = Readonly<Record<string, unknown>>;

interface StreamEvent {
  readonly type: string;
  readonly delta?: string | undefined;
  readonly item?: OutputItem | undefined;
  readonly message?: string | undefined;
  readonly response?: ResponseBody | undefined;
}

interface ResponseUsage {
  readonly input_tokens?: number | undefined;
  readonly output_tokens?: number | undefined;
}

interface IncompleteDetails {
  readonly reason?: string | null | undefined;
}

interface ResponseError {
  readonly message?: string | undefined;
}

interface ResponseBody {
  readonly usage?: ResponseUsage | null | undefined;
  readonly incomplete_details?: IncompleteDetails | null | undefined;
  readonly error?: ResponseError | null | undefined;
}

interface FunctionCallItem {
  readonly type: 'function_call';
  readonly call_id: string;
  readonly name: string;
  readonly arguments: string;
}

const eventSchema: ZodType<StreamEvent> = z.looseObject({
  type: z.string(),
  delta: z.string().optional(),
  item: z.record(z.string(), z.unknown()).optional(),
  message: z.string().optional(),
  response: z
    .looseObject({
      usage: z.looseObject({ input_tokens: z.number().optional(), output_tokens: z.number().optional() }).nullish(),
      incomplete_details: z.looseObject({ reason: z.string().nullish() }).nullish(),
      error: z.looseObject({ message: z.string().optional() }).nullish(),
    })
    .optional(),
});

const functionCallSchema: ZodType<FunctionCallItem> = z.looseObject({
  type: z.literal('function_call'),
  call_id: z.string().min(1),
  name: z.string().min(1),
  arguments: z.string(),
});

/**
 * Turns the Responses API's stream events into Orbit's. Text streams as `response.output_text.delta`;
 * each finished output item (`response.output_item.done`) is kept, tool calls are taken from the
 * `function_call` items, and the items go back unchanged on the next request, reasoning (with its
 * encrypted content) included, as OpenAI's function calling guide asks of reasoning models.
 */
export class OpenAiResponsesStreamReader {
  private readonly items: Array<OutputItem> = [];
  private readonly calls: Array<ChatToolCall> = [];
  private finished: boolean = false;

  public get isFinished(): boolean {
    return this.finished;
  }

  public read(data: string): ReadonlyArray<ModelStreamEvent> {
    let json: unknown;
    try {
      json = JSON.parse(data);
    } catch {
      throw new ProviderError('OpenAI sent a stream event that is not JSON.', undefined);
    }
    const parsed: ZodSafeParseResult<StreamEvent> = eventSchema.safeParse(json);
    if (!parsed.success) {
      throw new ProviderError('OpenAI sent a stream event Orbit could not read.', undefined);
    }
    const event: StreamEvent = parsed.data;
    switch (event.type) {
      case 'response.output_text.delta':
        return event.delta === undefined || event.delta === ''
          ? []
          : [{ kind: ModelStreamEventKind.Text, text: event.delta }];
      case 'response.output_item.done':
        if (event.item !== undefined) {
          this.keep(event.item);
        }
        return [];
      case 'response.completed':
        return this.finish(
          event.response,
          this.calls.length > 0 ? ModelFinishReason.ToolUse : ModelFinishReason.EndTurn,
        );
      case 'response.incomplete': {
        const reason: string = event.response?.incomplete_details?.reason ?? '';
        return this.finish(
          event.response,
          reason === 'max_output_tokens'
            ? ModelFinishReason.MaxTokens
            : reason === 'content_filter'
              ? ModelFinishReason.Refusal
              : ModelFinishReason.Other,
        );
      }
      case 'response.failed':
        throw new ProviderError(
          `OpenAI could not answer: ${event.response?.error?.message ?? 'the response failed'}.`,
          undefined,
        );
      case 'error':
        throw new ProviderError(`OpenAI reported an error: ${event.message ?? 'unknown'}.`, undefined);
      default:
        return [];
    }
  }

  private keep(item: OutputItem): void {
    this.items.push(item);
    const call: ZodSafeParseResult<FunctionCallItem> = functionCallSchema.safeParse(item);
    if (call.success) {
      this.calls.push({
        id: call.data.call_id,
        name: fromWireToolName(call.data.name),
        input: parseToolInput(call.data.arguments),
      });
    }
  }

  private finish(response: ResponseBody | undefined, reason: ModelFinishReason): ReadonlyArray<ModelStreamEvent> {
    this.finished = true;
    const usage: ModelUsage = {
      inputTokens: response?.usage?.input_tokens ?? 0,
      outputTokens: response?.usage?.output_tokens ?? 0,
      cost: undefined,
    };
    return [
      ...this.calls.map((call: ChatToolCall): ModelStreamEvent => ({ kind: ModelStreamEventKind.ToolCall, call })),
      { kind: ModelStreamEventKind.Usage, usage },
      {
        kind: ModelStreamEventKind.Replay,
        replay: { kind: AiProviderKind.OpenAiCompatible, content: JSON.stringify(this.items) },
      },
      { kind: ModelStreamEventKind.Finish, reason },
    ];
  }
}
