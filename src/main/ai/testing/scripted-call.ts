import { ModelFinishReason } from '../providers/model-finish-reason';
import type { ModelStreamEvent } from '../providers/model-stream-event';
import { ModelStreamEventKind } from '../providers/model-stream-event-kind';

/**
 * A scripted answer that calls one tool, after some text.
 * @param id The call's id.
 * @param name The action's name.
 * @param input The input.
 * @param text What the model says first.
 * @returns Returns the answer's events.
 */
export function scriptedCall(
  id: string,
  name: string,
  input: Readonly<Record<string, unknown>>,
  text: string = '',
): ReadonlyArray<ModelStreamEvent> {
  const events: Array<ModelStreamEvent> = [];
  if (text !== '') {
    events.push({ kind: ModelStreamEventKind.Text, text });
  }
  events.push(
    { kind: ModelStreamEventKind.ToolCall, call: { id, name, input } },
    { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 100, outputTokens: 20, cost: undefined } },
    { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse },
  );
  return events;
}
