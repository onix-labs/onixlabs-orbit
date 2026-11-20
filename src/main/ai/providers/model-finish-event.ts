import type { ModelFinishReason } from './model-finish-reason';
import type { ModelStreamEventKind } from './model-stream-event-kind';

/**
 * The answer is complete.
 */
export interface ModelFinishEvent {
  readonly kind: ModelStreamEventKind.Finish;
  readonly reason: ModelFinishReason;
}
