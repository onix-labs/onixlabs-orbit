import { createHash } from 'node:crypto';

import type { FetchFunction } from '../fetch-function';
import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import type { ModelTool } from '../model-tool';
import { ProviderError } from '../provider-error';
import { readErrorMessage } from '../read-error-message';
import { readServerSentEvents } from '../read-server-sent-events';
import { withoutSchemaKeyword } from '../without-schema-keyword';
import { OpenAiCompatibleProvider } from './openai-compatible-provider';
import { OpenAiResponsesStreamReader } from './openai-responses-stream-reader';
import { toResponsesInput } from './to-responses-input';

/**
 * OpenAI itself, through the Responses API (`/v1/responses`). OpenAI's current models call tools
 * only there ("Tool calling requires the Responses API" on their model pages), so Chat Completions
 * is kept for the services that copy it. Nothing is stored at OpenAI (`store: false`); reasoning
 * comes back encrypted and is sent back with the conversation. OpenAI caches the start of a request
 * by itself; the cache key, taken from the agent's instructions, sends one agent's calls to the same
 * cache, so the unchanged instructions, tools and start of the conversation are billed at the
 * cached rate.
 */
export class OpenAiResponsesProvider extends OpenAiCompatibleProvider {
  public constructor(baseUrl: string, apiKey: string, fetch: FetchFunction) {
    super(baseUrl, apiKey, fetch);
  }

  public override async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const body: Readonly<Record<string, unknown>> = {
      model: request.model,
      instructions: request.system,
      input: toResponsesInput(request.messages),
      stream: true,
      store: false,
      prompt_cache_key: createHash('sha256').update(request.system).digest('hex').slice(0, 32),
      include: ['reasoning.encrypted_content'],
      ...(request.tools.length === 0
        ? {}
        : {
            tools: request.tools.map((tool: ModelTool): Readonly<Record<string, unknown>> => ({
              type: 'function',
              name: tool.name,
              description: tool.description,
              parameters: withoutSchemaKeyword(tool.inputSchema),
              strict: false,
            })),
          }),
    };
    const response: Response = await this.fetch(`${this.baseUrl}/responses`, {
      method: 'POST',
      headers: { ...this.authorization(), 'content-type': 'application/json', accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok || response.body === null) {
      throw new ProviderError(await readErrorMessage(response), response.status);
    }
    const reader: OpenAiResponsesStreamReader = new OpenAiResponsesStreamReader();
    for await (const event of readServerSentEvents(response.body)) {
      yield* reader.read(event.data);
      if (reader.isFinished) {
        return;
      }
    }
    throw new ProviderError('The answer stopped before it was finished.', undefined);
  }
}
