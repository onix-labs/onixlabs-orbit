import type { ModelFinishEvent } from './model-finish-event';
import type { ModelReplayEvent } from './model-replay-event';
import type { ModelTextEvent } from './model-text-event';
import type { ModelToolCallEvent } from './model-tool-call-event';
import type { ModelUsageEvent } from './model-usage-event';

/**
 * One streamed event from a model, in Orbit's own shape whatever the provider. Modelled on Studio's
 * harness events (text, tool start/end, usage), so providers could move into harness processes
 * later without the agent loop changing.
 */
export type ModelStreamEvent =
  ModelTextEvent | ModelToolCallEvent | ModelUsageEvent | ModelReplayEvent | ModelFinishEvent;
