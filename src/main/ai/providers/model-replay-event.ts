import type { ChatReplay } from '@shared/ai/chat-replay';

import type { ModelStreamEventKind } from './model-stream-event-kind';

/**
 * The assistant message exactly as the provider sent it, to send back unchanged next time.
 */
export interface ModelReplayEvent {
  readonly kind: ModelStreamEventKind.Replay;
  readonly replay: ChatReplay;
}
