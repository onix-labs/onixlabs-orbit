import type { ModelStreamEventKind } from './model-stream-event-kind';
import type { ModelUsage } from './model-usage';

/**
 * What the call used.
 */
export interface ModelUsageEvent {
  readonly kind: ModelStreamEventKind.Usage;
  readonly usage: ModelUsage;
}
