import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { FetchFunction } from '../fetch-function';
import { ModelProvider } from '../model-provider';
import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import type { ModelTool } from '../model-tool';
import { ProviderError } from '../provider-error';
import { readErrorMessage } from '../read-error-message';
import { readServerSentEvents } from '../read-server-sent-events';
import { withoutSchemaKeyword } from '../without-schema-keyword';
import { OpenAiStreamReader } from './openai-stream-reader';
import { toGeminiSchema } from './to-gemini-schema';
import { toOpenAiMessages } from './to-openai-messages';

interface ModelEntry {
  readonly id: string;
}

interface ModelList {
  readonly data: ReadonlyArray<ModelEntry>;
}

const modelListSchema: ZodType<ModelList> = z.looseObject({ data: z.array(z.looseObject({ id: z.string() })) });

/**
 * Any service that speaks OpenAI's Chat Completions format with tools: OpenAI itself, Gemini's
 * OpenAI endpoint, xAI, DeepSeek, Ollama and custom addresses. The base URL includes the version
 * path (`https://api.openai.com/v1`).
 */
export class OpenAiCompatibleProvider extends ModelProvider {
  protected readonly baseUrl: string;

  public constructor(
    baseUrl: string,
    private readonly apiKey: string | undefined,
    protected readonly fetch: FetchFunction,
  ) {
    super();
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const body: Readonly<Record<string, unknown>> = {
      model: request.model,
      messages: toOpenAiMessages(request.system, request.messages),
      stream: true,
      stream_options: { include_usage: true },
      ...(request.tools.length === 0
        ? {}
        : {
            tools: request.tools.map((tool: ModelTool): Readonly<Record<string, unknown>> => ({
              type: 'function',
              function: {
                name: tool.name,
                description: tool.description,
                parameters: this.isGemini() ? toGeminiSchema(tool.inputSchema) : withoutSchemaKeyword(tool.inputSchema),
              },
            })),
          }),
    };
    const response: Response = await this.fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...this.authorization(), 'content-type': 'application/json', accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok || response.body === null) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const reader: OpenAiStreamReader = new OpenAiStreamReader();
    for await (const event of readServerSentEvents(response.body)) {
      if (event.data.trim() === '[DONE]') {
        break;
      }
      yield* reader.read(event.data);
    }
    yield* reader.finish();
  }

  public async listModels(signal: AbortSignal): Promise<ReadonlyArray<string>> {
    const response: Response = await this.fetch(`${this.baseUrl}/models`, {
      method: 'GET',
      headers: this.authorization(),
      signal,
    });
    if (!response.ok) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const list: ZodSafeParseResult<ModelList> = modelListSchema.safeParse(await response.json());
    if (!list.success) {
      throw new ProviderError('The service sent a model list Orbit could not read.', undefined);
    }
    return list.data.data.map((entry: ModelEntry): string => entry.id.replace(/^models\//, ''));
  }

  // Gemini's OpenAI-compatible endpoint takes only its OpenAPI subset in function parameters.
  private isGemini(): boolean {
    try {
      return new URL(this.baseUrl).hostname === 'generativelanguage.googleapis.com';
    } catch {
      return false;
    }
  }

  protected authorization(): Readonly<Record<string, string>> {
    return this.apiKey === undefined ? {} : { authorization: `Bearer ${this.apiKey}` };
  }
}
