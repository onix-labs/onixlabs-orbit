import { ModelFinishReason } from '../providers/model-finish-reason';
import type { ModelStreamEvent } from '../providers/model-stream-event';
import { ModelStreamEventKind } from '../providers/model-stream-event-kind';

/**
 * A scripted answer that is only text.
 * @param text The text.
 * @returns Returns the answer's events.
 */
export function scriptedText(text: string): ReadonlyArray<ModelStreamEvent> {
  return [
    { kind: ModelStreamEventKind.Text, text },
    { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 100, outputTokens: 20, cost: undefined } },
    { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.EndTurn },
  ];
}
