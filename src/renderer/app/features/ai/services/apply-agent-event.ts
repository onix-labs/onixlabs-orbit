import type { AgentEvent } from '@shared/ai/agent-event';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import { RunFinishReason } from '@shared/ai/run-finish-reason';

import type { LiveRun } from './live-run';
import type { TranscriptItem } from './transcript-item';
import { TranscriptItemKind } from './transcript-item-kind';

const idle: LiveRun = { items: [], running: false, error: '', finish: undefined };

/**
 * Folds one agent event into a run's live lines: text joins the line it continues, a tool call
 * starts a line of its own and is filled in when it finishes.
 * @param run The run so far.
 * @param event The event.
 * @returns Returns the run with the event applied.
 */
export function applyAgentEvent(run: LiveRun | undefined, event: AgentEvent): LiveRun {
  const current: LiveRun = run ?? idle;
  switch (event.kind) {
    case AgentEventKind.RunStarted:
      return { items: [], running: true, error: '', finish: undefined };
    case AgentEventKind.Text: {
      const last: TranscriptItem | undefined = current.items.at(-1);
      if (last?.kind === TranscriptItemKind.Assistant) {
        return { ...current, items: [...current.items.slice(0, -1), { ...last, text: last.text + event.text }] };
      }
      const line: TranscriptItem = {
        key: `live-${String(current.items.length)}`,
        kind: TranscriptItemKind.Assistant,
        text: event.text,
        call: undefined,
        result: undefined,
        messageIndex: undefined,
        incomplete: false,
      };
      return { ...current, items: [...current.items, line] };
    }
    case AgentEventKind.ToolStarted:
      return {
        ...current,
        items: [
          ...current.items,
          {
            key: `live-${String(current.items.length)}`,
            kind: TranscriptItemKind.Tool,
            text: '',
            call: event.toolCall,
            result: undefined,
            messageIndex: undefined,
            incomplete: false,
          },
        ],
      };
    case AgentEventKind.ToolFinished:
      return {
        ...current,
        items: current.items.map((item: TranscriptItem): TranscriptItem =>
          item.call !== undefined && item.call.id === event.toolCall?.id ? { ...item, result: event.toolResult } : item,
        ),
      };
    case AgentEventKind.RunFinished:
      return {
        ...current,
        running: false,
        error: event.finish === RunFinishReason.Failed ? event.text || 'The agent failed.' : '',
        finish: event.finish,
      };
  }
}
