import type { ModelStreamEventKind } from './model-stream-event-kind';

/**
 * The next piece of the model's answer.
 */
export interface ModelTextEvent {
  readonly kind: ModelStreamEventKind.Text;
  readonly text: string;
}
