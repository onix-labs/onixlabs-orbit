import type { ModelInfo } from './model-info';
import type { ModelRequest } from './model-request';
import type { ModelStreamEvent } from './model-stream-event';

/**
 * One AI service, in-process. The agent loop knows only this; each wire format is one subclass.
 * Everything a provider says is checked with zod before it is believed.
 */
export abstract class ModelProvider {
  /**
   * Calls the model and streams its answer. Ends with a finish event, or throws.
   * @param request The call.
   * @param signal Stops the call.
   */
  public abstract stream(request: ModelRequest, signal: AbortSignal): AsyncIterable<ModelStreamEvent>;

  /** The models the service offers to this key. */
  public abstract listModels(signal: AbortSignal): Promise<ReadonlyArray<string>>;

  /**
   * The models the service offers to this key, with the limits it reports for each. Most services
   * report none, so by default every limit is left to Orbit's estimate.
   * @param signal Stops the call.
   * @returns Returns the models.
   */
  public async listModelInfo(signal: AbortSignal): Promise<ReadonlyArray<ModelInfo>> {
    return (await this.listModels(signal)).map((id: string): ModelInfo => ({
      id,
      contextWindow: undefined,
      maxOutputTokens: undefined,
    }));
  }
}
