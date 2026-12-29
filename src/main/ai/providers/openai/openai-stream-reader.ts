/* eslint-disable @typescript-eslint/naming-convention -- The interfaces here mirror the provider's snake_case wire format. */
import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { fromWireToolName } from '../from-wire-tool-name';
import { toWireToolName } from '../to-wire-tool-name';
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
  /** Gemini's own data, such as the thought signature it needs back with the call. */
  readonly extra_content?: Readonly<Record<string, unknown>> | null | undefined;
}

interface ChunkDelta {
  readonly content?: string | null | undefined;
  readonly tool_calls?: ReadonlyArray<ChunkToolCall> | null | undefined;
  readonly extra_content?: Readonly<Record<string, unknown>> | null | undefined;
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
  extra: Readonly<Record<string, unknown>> | undefined;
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
                  extra_content: z.record(z.string(), z.unknown()).nullish(),
                }),
              )
              .nullish(),
            extra_content: z.record(z.string(), z.unknown()).nullish(),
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
 * and sent when the stream ends. Gemini sends whole calls without an index, and attaches a thought
 * signature (`extra_content.google.thought_signature`) that must come back with the call on the
 * next request or Gemini 3 refuses it with 400; when one arrives, the message is kept to replay.
 */
export class OpenAiStreamReader {
  private readonly calls: Map<number, PendingCall> = new Map<number, PendingCall>();
  private usage: ModelUsage | undefined = undefined;
  private finishReason: string | undefined = undefined;
  private text: string = '';
  private extra: Readonly<Record<string, unknown>> | undefined = undefined;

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
        this.text += text;
        events.push({ kind: ModelStreamEventKind.Text, text });
      }
      this.extra = choice.delta?.extra_content ?? this.extra;
      for (const piece of choice.delta?.tool_calls ?? []) {
        this.addPiece(piece);
      }
    }
    return events;
  }

  public finish(): ReadonlyArray<ModelStreamEvent> {
    const pending: ReadonlyArray<readonly [number, PendingCall]> = [...this.calls.entries()].sort(
      ([a]: [number, PendingCall], [b]: [number, PendingCall]): number => a - b,
    );
    const calls: ReadonlyArray<ChatToolCall> = pending.map(
      ([index, call]: readonly [number, PendingCall]): ChatToolCall => ({
        id: call.id === '' ? `call_${String(index)}` : call.id,
        name: fromWireToolName(call.name),
        input: parseToolInput(call.json),
      }),
    );
    const events: Array<ModelStreamEvent> = calls.map((call: ChatToolCall): ModelStreamEvent => ({
      kind: ModelStreamEventKind.ToolCall,
      call,
    }));
    if (
      this.extra !== undefined ||
      pending.some(([, call]: readonly [number, PendingCall]): boolean => call.extra !== undefined)
    ) {
      events.push({
        kind: ModelStreamEventKind.Replay,
        replay: { kind: AiProviderKind.OpenAiCompatible, content: JSON.stringify(this.replayMessage(calls, pending)) },
      });
    }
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

  // The assistant message as the service sent it, with each call's own extra content, to send
  // back unchanged.
  private replayMessage(
    calls: ReadonlyArray<ChatToolCall>,
    pending: ReadonlyArray<readonly [number, PendingCall]>,
  ): Readonly<Record<string, unknown>> {
    return {
      role: 'assistant',
      content: this.text === '' ? null : this.text,
      ...(this.extra === undefined ? {} : { extra_content: this.extra }),
      ...(calls.length === 0
        ? {}
        : {
            tool_calls: calls.map((call: ChatToolCall, position: number): Readonly<Record<string, unknown>> => {
              const extra: Readonly<Record<string, unknown>> | undefined = pending[position]?.[1].extra;
              return {
                id: call.id,
                type: 'function',
                function: { name: toWireToolName(call.name), arguments: JSON.stringify(call.input) },
                ...(extra === undefined ? {} : { extra_content: extra }),
              };
            }),
          }),
    };
  }

  private addPiece(piece: ChunkToolCall): void {
    let index: number = piece.index ?? this.calls.size;
    const known: PendingCall | undefined = this.calls.get(index);
    // A piece with a different id under an index already taken is a new call.
    if (
      known !== undefined &&
      known.id !== '' &&
      piece.id !== undefined &&
      piece.id !== null &&
      piece.id !== known.id
    ) {
      index = Math.max(...this.calls.keys()) + 1;
    }
    const call: PendingCall = this.calls.get(index) ?? { id: '', name: '', json: '', extra: undefined };
    call.id = piece.id ?? call.id;
    call.name += piece.function?.name ?? '';
    call.json += piece.function?.arguments ?? '';
    call.extra = piece.extra_content ?? call.extra;
    this.calls.set(index, call);
  }
}
