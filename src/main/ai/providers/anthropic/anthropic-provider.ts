import { z, type ZodSafeParseResult, type ZodType } from 'zod';

import type { FetchFunction } from '../fetch-function';
import { ModelProvider } from '../model-provider';
import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import type { ModelTool } from '../model-tool';
import { ProviderError } from '../provider-error';
import { readErrorMessage } from '../read-error-message';
import { readServerSentEvents } from '../read-server-sent-events';
import { withoutSchemaKeyword } from '../without-schema-keyword';
import { AnthropicStreamReader } from './anthropic-stream-reader';
import { toAnthropicMessages } from './to-anthropic-messages';

interface ModelEntry {
  readonly id: string;
}

interface ModelList {
  readonly data: ReadonlyArray<ModelEntry>;
}

const modelListSchema: ZodType<ModelList> = z.looseObject({ data: z.array(z.looseObject({ id: z.string() })) });

const apiVersion: string = '2026-10-21';
const officialHost: string = 'api.anthropic.com';
const maxTokens: number = 64000;
// Models that accept server-side refusal fallbacks; a declined answer is retried on the model
// Anthropic recommends instead of simply stopping.
const fallbackModels: ReadonlySet<string> = new Set<string>([
  'claude-opus-5-5',
  'claude-opus-5',
  'claude-fable-5-1',
  'claude-sonnet-5-5',
]);

/**
 * Claude, through Anthropic's Messages API, streamed. The system prompt and the tools are the same
 * on every call of a conversation and answers are replayed unchanged, so prompt caching works and
 * thinking blocks stay valid. Features only Anthropic itself offers (prompt caching across the
 * request, eager tool input, refusal fallbacks) are only asked for at Anthropic's own address, so a
 * gateway at a custom address is not sent fields it may refuse.
 */
export class AnthropicProvider extends ModelProvider {
  private readonly baseUrl: string;

  public constructor(
    baseUrl: string,
    private readonly apiKey: string,
    private readonly fetch: FetchFunction,
  ) {
    super();
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const official: boolean = this.isOfficial();
    const useFallbacks: boolean = official && fallbackModels.has(request.model);
    const body: Readonly<Record<string, unknown>> = {
      model: request.model,
      max_tokens: maxTokens,
      system: request.system,
      messages: toAnthropicMessages(request.messages),
      stream: true,
      ...(request.tools.length === 0
        ? {}
        : {
            tools: request.tools.map((tool: ModelTool): Readonly<Record<string, unknown>> => ({
              name: tool.name,
              description: tool.description,
              input_schema: withoutSchemaKeyword(tool.inputSchema),
              ...(official ? { eager_input_streaming: true } : {}),
            })),
          }),
      ...(official ? { cache_control: { type: 'ephemeral' } } : {}),
      ...(useFallbacks ? { fallbacks: 'default' } : {}),
    };
    const response: Response = await this.fetch(`${this.baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        ...this.headers(),
        'content-type': 'application/json',
        accept: 'text/event-stream',
        ...(useFallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok || response.body === null) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const reader: AnthropicStreamReader = new AnthropicStreamReader();
    for await (const event of readServerSentEvents(response.body)) {
      yield* reader.read(event);
      if (reader.isFinished) {
        return;
      }
    }
    throw new ProviderError('The answer stopped before it was finished.', undefined);
  }

  public async listModels(signal: AbortSignal): Promise<ReadonlyArray<string>> {
    const response: Response = await this.fetch(`${this.baseUrl}/v1/models?limit=1000`, {
      method: 'GET',
      headers: this.headers(),
      signal,
    });
    if (!response.ok) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const list: ZodSafeParseResult<ModelList> = modelListSchema.safeParse(await response.json());
    if (!list.success) {
      throw new ProviderError('Anthropic sent a model list Orbit could not read.', undefined);
    }
    return list.data.data.map((entry: ModelEntry): string => entry.id);
  }

  private headers(): Readonly<Record<string, string>> {
    return { 'x-api-key': this.apiKey, 'anthropic-version': apiVersion };
  }

  private isOfficial(): boolean {
    try {
      return new URL(this.baseUrl).hostname === officialHost;
    } catch {
      return false;
    }
  }
}
