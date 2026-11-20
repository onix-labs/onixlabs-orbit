import type { FetchFunction } from '../providers/fetch-function';
import { OpenAiCompatibleProvider } from '../providers/openai/openai-compatible-provider';
import type { OllamaClient } from './ollama-client';
import type { OllamaModel } from '@shared/ai/ollama-model';

/**
 * Ollama as a model: chat through its OpenAI-compatible endpoint (`/v1`), models from its own list,
 * which names only what is downloaded.
 */
export class OllamaModelProvider extends OpenAiCompatibleProvider {
  public constructor(
    private readonly client: OllamaClient,
    fetch: FetchFunction,
  ) {
    super(`${client.baseUrl}/v1`, undefined, fetch);
  }

  public override async listModels(signal: AbortSignal): Promise<ReadonlyArray<string>> {
    const models: ReadonlyArray<OllamaModel> = await this.client.listModels(signal);
    return models.map((model: OllamaModel): string => model.name);
  }
}
