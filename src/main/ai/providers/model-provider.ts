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
}
