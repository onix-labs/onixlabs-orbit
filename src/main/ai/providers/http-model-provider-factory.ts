import { AiProviderKind } from '@shared/ai/ai-provider-kind';

import { AiSetupError } from '../ai-setup-error';
import type { StoredConnection } from '../connections/stored-connection';
import { OllamaClient } from '../ollama/ollama-client';
import { OllamaModelProvider } from '../ollama/ollama-model-provider';
import { AnthropicProvider } from './anthropic/anthropic-provider';
import type { FetchFunction } from './fetch-function';
import type { ModelProvider } from './model-provider';
import { ModelProviderFactory } from './model-provider-factory';
import { OpenAiCompatibleProvider } from './openai/openai-compatible-provider';
import { OpenAiResponsesProvider } from './openai/openai-responses-provider';

function isOpenAi(baseUrl: string): boolean {
  try {
    return new URL(baseUrl).hostname === 'api.openai.com';
  } catch {
    return false;
  }
}

/**
 * {@link ModelProviderFactory} for the real services, over `fetch`.
 */
export class HttpModelProviderFactory extends ModelProviderFactory {
  public constructor(private readonly fetch: FetchFunction) {
    super();
  }

  public create(connection: StoredConnection, apiKey: string | undefined): ModelProvider {
    switch (connection.kind) {
      case AiProviderKind.Anthropic:
        if (apiKey === undefined) {
          throw new AiSetupError(`Add a key to ${connection.label} in Assistant settings.`);
        }
        return new AnthropicProvider(connection.baseUrl, apiKey, this.fetch);
      case AiProviderKind.OpenAiCompatible:
        // OpenAI's own models call tools only through the Responses API.
        return apiKey !== undefined && isOpenAi(connection.baseUrl)
          ? new OpenAiResponsesProvider(connection.baseUrl, apiKey, this.fetch)
          : new OpenAiCompatibleProvider(connection.baseUrl, apiKey, this.fetch);
      case AiProviderKind.Ollama:
        return new OllamaModelProvider(new OllamaClient(connection.baseUrl, this.fetch), this.fetch);
    }
  }
}
