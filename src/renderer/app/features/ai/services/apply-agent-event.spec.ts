import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentEvent } from '@shared/ai/agent-event';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ConversationId } from '@shared/ai/conversation-id';
import { isConversationId } from '@shared/ai/is-conversation-id';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { describe, expect, it } from 'vitest';

import { applyAgentEvent } from './apply-agent-event';
import type { LiveRun } from './live-run';
import type { TranscriptItem } from './transcript-item';

const id: string = 'conv-1';

function event(kind: AgentEventKind, extra: Partial<AgentEvent> = {}): AgentEvent {
  if (!isConversationId(id)) {
    throw new Error('Bad id.');
  }
  const conversationId: ConversationId = id;
  return { conversationId, kind, text: '', toolCall: undefined, toolResult: undefined, finish: undefined, ...extra };
}

describe('applyAgentEvent', (): void => {
  it('joins text, and fills in a tool call when it finishes', (): void => {
    const call: ChatToolCall = {
      id: 'c1',
      name: 'todos.create-todo',
      input: { title: 'Milk' },
    };
    let run: LiveRun = applyAgentEvent(undefined, event(AgentEventKind.RunStarted));
    run = applyAgentEvent(run, event(AgentEventKind.Text, { text: 'Adding' }));
    run = applyAgentEvent(run, event(AgentEventKind.Text, { text: ' it' }));
    run = applyAgentEvent(run, event(AgentEventKind.ToolStarted, { toolCall: call }));
    run = applyAgentEvent(
      run,
      event(AgentEventKind.ToolFinished, {
        toolCall: call,
        toolResult: {
          callId: 'c1',
          name: call.name,
          status: ToolCallStatus.Succeeded,
          content: 'ok',
          output: 'ok',
          untrusted: false,
        },
      }),
    );
    run = applyAgentEvent(run, event(AgentEventKind.RunFinished, { finish: RunFinishReason.Failed, text: 'No key.' }));
    expect(run.items.map((item: TranscriptItem): string => `${item.kind}:${item.text}`)).toEqual([
      'assistant:Adding it',
      'tool:',
    ]);
    expect(run.items[1]?.result?.status).toBe(ToolCallStatus.Succeeded);
    expect(run).toMatchObject({ running: false, error: 'No key.', finish: RunFinishReason.Failed });
  });

  it('remembers that the run stopped at its step limit, without calling it a failure', (): void => {
    let run: LiveRun = applyAgentEvent(undefined, event(AgentEventKind.RunStarted));
    run = applyAgentEvent(run, event(AgentEventKind.RunFinished, { finish: RunFinishReason.StepLimit }));

    expect(run).toMatchObject({ running: false, error: '', finish: RunFinishReason.StepLimit });
  });
});
