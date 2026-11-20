/* eslint-disable @typescript-eslint/naming-convention -- The interfaces here mirror the provider's snake_case wire format. */
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import { z, type ZodSafeParseResult, type ZodType } from 'zod';

import { fromWireToolName } from '../from-wire-tool-name';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import type { ModelUsage } from '../model-usage';
import { parseToolInput } from '../parse-tool-input';
import { ProviderError } from '../provider-error';

interface ChunkFunction {
  readonly name?: string | null | undefined;
  readonly arguments?: string | null | undefined;
}

interface ChunkToolCall {
  readonly index?: number | undefined;
  readonly id?: string | null | undefined;
  readonly function?: ChunkFunction | null | undefined;
}

interface ChunkDelta {
  readonly content?: string | null | undefined;
  readonly tool_calls?: ReadonlyArray<ChunkToolCall> | null | undefined;
}

interface ChunkChoice {
  readonly delta?: ChunkDelta | null | undefined;
  readonly finish_reason?: string | null | undefined;
}

interface ChunkUsage {
  readonly prompt_tokens?: number | null | undefined;
  readonly completion_tokens?: number | null | undefined;
  readonly cost?: number | null | undefined;
}

interface Chunk {
  readonly choices?: ReadonlyArray<ChunkChoice> | null | undefined;
  readonly usage?: ChunkUsage | null | undefined;
}

interface PendingCall {
  id: string;
  name: string;
  json: string;
}

const chunkSchema: ZodType<Chunk> = z.looseObject({
  choices: z
    .array(
      z.looseObject({
        delta: z
          .looseObject({
            content: z.string().nullish(),
            tool_calls: z
              .array(
                z.looseObject({
                  index: z.number().optional(),
                  id: z.string().nullish(),
                  function: z.looseObject({ name: z.string().nullish(), arguments: z.string().nullish() }).nullish(),
                }),
              )
              .nullish(),
          })
          .nullish(),
        finish_reason: z.string().nullish(),
      }),
    )
    .nullish(),
  usage: z
    .looseObject({
      prompt_tokens: z.number().nullish(),
      completion_tokens: z.number().nullish(),
      cost: z.number().nullish(),
    })
    .nullish(),
});

const finishReasons: ReadonlyMap<string, ModelFinishReason> = new Map<string, ModelFinishReason>([
  ['stop', ModelFinishReason.EndTurn],
  ['tool_calls', ModelFinishReason.ToolUse],
  ['function_call', ModelFinishReason.ToolUse],
  ['length', ModelFinishReason.MaxTokens],
  ['content_filter', ModelFinishReason.Refusal],
]);

/**
 * Turns Chat Completions stream chunks into Orbit's events. Tool calls arrive in pieces keyed by
 * index (the id and name in the first, the arguments spread over many), so they are put together
 * and sent when the stream ends.
 */
export class OpenAiStreamReader {
  private readonly calls: Map<number, PendingCall> = new Map<number, PendingCall>();
  private usage: ModelUsage | undefined = undefined;
  private finishReason: string | undefined = undefined;

  public read(data: string): ReadonlyArray<ModelStreamEvent> {
    let json: unknown;
    try {
      json = JSON.parse(data);
    } catch {
      throw new ProviderError('The service sent a stream chunk that is not JSON.', undefined);
    }
    const parsed: ZodSafeParseResult<Chunk> = chunkSchema.safeParse(json);
    if (!parsed.success) {
      throw new ProviderError('The service sent a stream chunk Orbit could not read.', undefined);
    }
    const chunk: Chunk = parsed.data;
    if (chunk.usage !== undefined && chunk.usage !== null) {
      this.usage = {
        inputTokens: chunk.usage.prompt_tokens ?? 0,
        outputTokens: chunk.usage.completion_tokens ?? 0,
        cost: chunk.usage.cost ?? undefined,
      };
    }
    const events: Array<ModelStreamEvent> = [];
    for (const choice of chunk.choices ?? []) {
      this.finishReason = choice.finish_reason ?? this.finishReason;
      const text: string = choice.delta?.content ?? '';
      if (text !== '') {
        events.push({ kind: ModelStreamEventKind.Text, text });
      }
      for (const piece of choice.delta?.tool_calls ?? []) {
        this.addPiece(piece);
      }
    }
    return events;
  }

  public finish(): ReadonlyArray<ModelStreamEvent> {
    const calls: ReadonlyArray<ChatToolCall> = [...this.calls.entries()]
      .sort(([a]: [number, PendingCall], [b]: [number, PendingCall]): number => a - b)
      .map(([index, call]: [number, PendingCall]): ChatToolCall => ({
        id: call.id === '' ? `call_${String(index)}` : call.id,
        name: fromWireToolName(call.name),
        input: parseToolInput(call.json),
      }));
    const events: Array<ModelStreamEvent> = calls.map((call: ChatToolCall): ModelStreamEvent => ({
      kind: ModelStreamEventKind.ToolCall,
      call,
    }));
    if (this.usage !== undefined) {
      events.push({ kind: ModelStreamEventKind.Usage, usage: this.usage });
    }
    const reason: ModelFinishReason =
      calls.length > 0
        ? ModelFinishReason.ToolUse
        : (finishReasons.get(this.finishReason ?? '') ?? ModelFinishReason.Other);
    events.push({ kind: ModelStreamEventKind.Finish, reason });
    return events;
  }

  private addPiece(piece: ChunkToolCall): void {
    const index: number = piece.index ?? this.calls.size;
    const call: PendingCall = this.calls.get(index) ?? { id: '', name: '', json: '' };
    call.id = piece.id ?? call.id;
    call.name += piece.function?.name ?? '';
    call.json += piece.function?.arguments ?? '';
    this.calls.set(index, call);
  }
}
