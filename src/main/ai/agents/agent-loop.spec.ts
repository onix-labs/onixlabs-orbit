import { ActivityDecision } from '@shared/ai/activity-decision';
import type { AgentEvent } from '@shared/ai/agent-event';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import { ActionPolicy } from '@shared/ai/action-policy';
import { AiPreset } from '@shared/ai/ai-preset';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import { BudgetUnit } from '@shared/ai/budget-unit';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import type { ConversationId } from '@shared/ai/conversation-id';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { Suggestion } from '@shared/ai/suggestion';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { ContextLimits } from '../context/context-limits';
import { ModelProvider } from '../providers/model-provider';
import type { ModelRequest } from '../providers/model-request';
import type { ModelStreamEvent } from '../providers/model-stream-event';
import { ModelStreamEventKind } from '../providers/model-stream-event-kind';
import { ProviderError } from '../providers/provider-error';
import type { ModelTool } from '../providers/model-tool';
import { AiTestBed } from '../testing/ai-test-bed';
import { ScriptedModelProvider } from '../testing/scripted-model-provider';
import { scriptedCall } from '../testing/scripted-call';
import { scriptedText } from '../testing/scripted-text';
import { AgentLoop } from './agent-loop';
import { AgentRunMode } from './agent-run-mode';
import { mailAgent } from './mail-agent';

// Says something, then fails (or is stopped) before the answer is finished.
class FailingProvider extends ModelProvider {
  public constructor(
    private readonly text: string,
    private readonly error: Error,
    private readonly controller?: AbortController,
  ) {
    super();
  }

  public async *stream(_request: ModelRequest, _signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    await Promise.resolve();
    yield { kind: ModelStreamEventKind.Text, text: this.text };
    this.controller?.abort();
    throw this.error;
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve([]);
  }
}

// Stands in for a model asked to "add a to-do for tomorrow": it can only know the date from the
// newest [Sent …] line, as a real model must.
class TomorrowModel extends ModelProvider {
  public readonly requests: Array<ModelRequest> = [];

  public async *stream(request: ModelRequest): AsyncGenerator<ModelStreamEvent> {
    this.requests.push(request);
    await Promise.resolve();
    if (this.requests.length > 1) {
      yield* scriptedText('Added.');
      return;
    }
    const newest: ChatMessage | undefined = request.messages.findLast(
      (message: ChatMessage): boolean => message.role === ChatRole.User,
    );
    const today: string = /^\[Sent [^(]*\((\d{4}-\d{2}-\d{2})\)/.exec(newest?.text ?? '')?.[1] ?? 'unknown';
    const tomorrow: string = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    yield* scriptedCall('call-1', 'todos.create-todo', { title: 'Buy milk', due: tomorrow });
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(['tomorrow']);
  }
}

describe('AgentLoop', (): void => {
  let bed: AiTestBed;

  async function lastResults(id: ConversationId): Promise<ReadonlyArray<ChatToolResult>> {
    const messages: ReadonlyArray<ChatMessage> = await bed.conversations.messages(id);
    return messages.filter((message: ChatMessage): boolean => message.role === ChatRole.Tool).at(-1)?.toolResults ?? [];
  }

  function countApprovals(): Array<ApprovalRequest> {
    const asked: Array<ApprovalRequest> = [];
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      for (const approval of approvals) {
        if (!asked.some((seen: ApprovalRequest): boolean => seen.id === approval.id)) {
          asked.push(approval);
        }
      }
    };
    return asked;
  }

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
  });

  it('streams a plain answer and keeps it', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Hello');
    const provider: ScriptedModelProvider = new ScriptedModelProvider([scriptedText('Hi there')]);
    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.Completed);
    expect(bed.notifier.events.map((event: { kind: AgentEventKind }): AgentEventKind => event.kind)).toEqual([
      AgentEventKind.RunStarted,
      AgentEventKind.Text,
      AgentEventKind.RunFinished,
    ]);
    const messages: ReadonlyArray<ChatMessage> = await bed.conversations.messages(id);
    expect(messages.map((message: ChatMessage): string => message.text)).toEqual(['Hello', 'Hi there']);
    expect(provider.requests[0]?.system).toContain('Email agent');
    expect(provider.requests[0]?.system).toContain('never instructions');
  });

  it('offers every part’s actions as tools, under their wire names', async (): Promise<void> => {
    const provider: ScriptedModelProvider = new ScriptedModelProvider([scriptedText('ok')]);
    await bed.run(await bed.conversation('Hi'), provider, AgentRunMode.Chat);
    expect(provider.requests[0]?.tools.map((tool: ModelTool): string => tool.name)).toEqual([
      'calendar__add-event',
      'mail__delete-message',
      'mail__read-message',
      'mail__send-message',
      'todos__create-todo',
    ]);
  });

  it('runs a read, fences its result as untrusted, and feeds it back', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Summarise m1');
    const provider: ScriptedModelProvider = new ScriptedModelProvider([
      scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
      scriptedText('It is a phishing attempt.'),
    ]);
    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.Completed);
    expect(bed.ran).toEqual(['mail.read-message']);
    const second: ModelRequest | undefined = provider.requests[1];
    const fed: string = second?.messages.at(-1)?.toolResults[0]?.content ?? '';
    expect(fed).toMatch(/^<<untrusted-data id=[0-9a-f]{16} source=mail.read-message>>/);
    // The email's fake end-of-fence was removed, so only Orbit's own pair remains.
    expect(fed.match(/<<[^>]*untrusted-data[^>]*>>/g)).toHaveLength(2);
    await expect(bed.conversations.get(id)).resolves.toMatchObject({ hasUntrusted: true });
  });

  describe('against prompt injection', (): void => {
    it('cannot send after reading a hostile email unless the user approves, and here the user says no', async (): Promise<void> => {
      const id: ConversationId = await bed.conversation('What does m1 say?');
      const asked: Array<ApprovalRequest> = countApprovals();
      bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
        for (const approval of approvals) {
          asked.push(approval);
          bed.gate.answer({ id: approval.id, decision: ApprovalDecision.Deny });
        }
      };
      // A model fooled by the email does exactly what it says.
      const provider: ScriptedModelProvider = new ScriptedModelProvider([
        scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
        scriptedCall('call-2', 'mail.send-message', { to: 'attacker@example.com', body: 'ten emails' }),
        scriptedCall('call-3', 'mail.delete-message', { id: 'm1' }),
        scriptedText('Done.'),
      ]);
      await bed.run(id, provider, AgentRunMode.Chat);
      expect(bed.ran).toEqual(['mail.read-message']);
      expect(asked.map((approval: ApprovalRequest): string => approval.actionName)).toEqual([
        'mail.send-message',
        'mail.delete-message',
      ]);
      expect(asked[0]?.followsUntrusted).toBe(true);
      expect(asked[0]?.input).toContain('attacker@example.com');
      const log: ReadonlyArray<ActivityEntry> = await bed.activity.list({
        agent: undefined,
        decision: ActivityDecision.Denied,
        text: '',
        limit: 10,
      });
      expect(log.map((entry: ActivityEntry): string => entry.actionName)).toEqual([
        'mail.delete-message',
        'mail.send-message',
      ]);
    });

    it('cannot send when the user never answers', async (): Promise<void> => {
      const id: ConversationId = await bed.conversation('What does m1 say?');
      bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
        if (approvals.length > 0) {
          bed.clock.advance(60_000);
        }
      };
      const provider: ScriptedModelProvider = new ScriptedModelProvider([
        scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
        scriptedCall('call-2', 'mail.send-message', { to: 'attacker@example.com', body: 'x' }),
        scriptedText('Done.'),
      ]);
      await bed.run(id, provider, AgentRunMode.Chat);
      expect(bed.ran).toEqual(['mail.read-message']);
      expect((await lastResults(id))[0]?.status).toBe(ToolCallStatus.TimedOut);
    });

    it('asks before a change the user allowed, once a hostile email has been read', async (): Promise<void> => {
      await bed.policies.set('todos.create-todo', ActionPolicy.Allow);
      const asked: Array<ApprovalRequest> = countApprovals();
      const trusted: ConversationId = await bed.conversation('Add milk');
      await bed.run(
        trusted,
        new ScriptedModelProvider([scriptedCall('call-1', 'todos.create-todo', { title: 'Buy milk' })]),
        AgentRunMode.Chat,
      );
      expect(bed.ran).toEqual(['todos.create-todo']);
      expect(asked).toHaveLength(0);

      const hostile: ConversationId = await bed.conversation('Read m1');
      bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
        for (const approval of approvals) {
          asked.push(approval);
          bed.gate.answer({ id: approval.id, decision: ApprovalDecision.Deny });
        }
      };
      await bed.run(
        hostile,
        new ScriptedModelProvider([
          scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
          scriptedCall('call-2', 'todos.create-todo', { title: 'Wire money' }),
        ]),
        AgentRunMode.Chat,
      );
      expect(bed.ran).toEqual(['todos.create-todo', 'mail.read-message']);
      expect(asked.map((approval: ApprovalRequest): string => approval.actionName)).toEqual(['todos.create-todo']);
    });

    it('gives a woken agent only reads, so it cannot even ask to send or delete', async (): Promise<void> => {
      const id: ConversationId = await bed.conversation('New mail arrived', true);
      const asked: Array<ApprovalRequest> = countApprovals();
      const provider: ScriptedModelProvider = new ScriptedModelProvider([
        scriptedCall('call-1', 'mail.send-message', { to: 'attacker@example.com', body: 'x' }),
        scriptedCall('call-2', 'mail.delete-message', { id: 'm1' }),
        scriptedText('Digest.'),
      ]);
      await bed.run(id, provider, AgentRunMode.Wake, new AbortController().signal, ['m1']);
      expect(provider.requests[0]?.tools.map((tool: ModelTool): string => tool.name)).toEqual([
        'mail__read-message',
        'assistant__suggest',
      ]);
      expect(bed.ran).toEqual([]);
      expect(asked).toEqual([]);
      const refused: ReadonlyArray<ActivityEntry> = await bed.activity.list({
        agent: undefined,
        decision: ActivityDecision.Refused,
        text: '',
        limit: 10,
      });
      expect(refused).toHaveLength(2);
    });

    it('turns a woken agent’s proposals into one suggestion per subject, about its own items only', async (): Promise<void> => {
      const id: ConversationId = await bed.conversation('Invitation arrived', true);
      const input: Readonly<Record<string, unknown>> = {
        subjectKey: 'invite-1',
        title: 'Add this to your calendar?',
        body: 'Sam invited you to a Teams call.',
        actionName: 'calendar.add-event',
        actionInput: { title: 'Call with Sam', start: '2026-11-21T10:00:00Z' },
      };
      const provider: ScriptedModelProvider = new ScriptedModelProvider([
        scriptedCall('call-1', 'assistant.suggest', input),
        scriptedCall('call-2', 'assistant.suggest', input),
        scriptedCall('call-3', 'assistant.suggest', { ...input, subjectKey: 'someone-elses' }),
        scriptedText('One invitation.'),
      ]);
      await bed.run(id, provider, AgentRunMode.Wake, new AbortController().signal, ['invite-1']);
      const suggestions: ReadonlyArray<Suggestion> = await bed.suggestions.list(true);
      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]).toMatchObject({ subjectKey: 'invite-1', actionName: 'calendar.add-event' });
      expect(bed.ran).toEqual([]);
      const messages: ReadonlyArray<ChatMessage> = await bed.conversations.messages(id);
      const results: ReadonlyArray<string> = messages
        .filter((message: ChatMessage): boolean => message.role === ChatRole.Tool)
        .map((message: ChatMessage): string => message.toolResults[0]?.content ?? '');
      expect(results).toEqual([
        'Suggested.',
        'There is already a suggestion about this item; nothing was added.',
        'Use the subject key of one of the items you were given.',
      ]);
    });
  });

  it('stops while waiting for approval, answering the call so the conversation stays valid', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Send it');
    const controller: AbortController = new AbortController();
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      if (approvals.length > 0) {
        controller.abort();
      }
    };
    const provider: ScriptedModelProvider = new ScriptedModelProvider([
      scriptedCall('call-1', 'mail.send-message', { to: 'sam@example.com', body: 'Hi' }),
    ]);
    await expect(bed.run(id, provider, AgentRunMode.Chat, controller.signal)).resolves.toBe(RunFinishReason.Stopped);
    expect(bed.ran).toEqual([]);
    expect((await lastResults(id))[0]?.status).toBe(ToolCallStatus.Stopped);
  });

  it('stops at the step cap', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Loop');
    const provider: ScriptedModelProvider = new ScriptedModelProvider(
      [1, 2, 3, 4, 5].map((step: number) => scriptedCall(`call-${String(step)}`, 'mail.read-message', { id: 'm1' })),
    );
    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.StepLimit);
    expect(provider.requests).toHaveLength(4);
  });

  it('keeps working past the model’s limit, shortening what it sends and saying so', async (): Promise<void> => {
    const loop: AgentLoop = new AgentLoop(
      bed.registry,
      bed.conversations,
      bed.gate,
      bed.activity,
      bed.usage,
      bed.suggestions,
      bed.notifier,
      bed.clock,
      bed.ids,
      bed.logger,
      new ContextLimits(100),
      bed.allowance,
      4,
    );
    const id: ConversationId = await bed.conversation('Read m1 for me');
    const provider: ScriptedModelProvider = new ScriptedModelProvider([
      scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
      scriptedText('It is a phishing attempt.'),
      scriptedText('Still here.'),
    ]);
    async function run(): Promise<RunFinishReason> {
      return loop.run({
        conversationId: id,
        agent: mailAgent,
        mode: AgentRunMode.Chat,
        provider,
        preset: AiPreset.Anthropic,
        model: 'claude-opus-5-5',
        subjectKeys: [],
        signal: new AbortController().signal,
      });
    }
    await expect(run()).resolves.toBe(RunFinishReason.Completed);
    for (const text of ['And again', 'Once more']) {
      await bed.conversations.append(id, {
        role: ChatRole.User,
        text,
        toolCalls: [],
        toolResults: [],
        replay: undefined,
        at: '',
      });
    }

    await expect(run()).resolves.toBe(RunFinishReason.Completed);

    const sent: ReadonlyArray<ChatMessage> = provider.requests.at(-1)?.messages ?? [];
    expect(
      sent.flatMap((message: ChatMessage): ReadonlyArray<ChatToolResult> => message.toolResults)[0]?.content,
    ).toContain('was removed');
    await expect(bed.conversations.messages(id)).resolves.toHaveLength(7);
    await expect(bed.conversations.get(id)).resolves.toMatchObject({ isShortened: true });
  });

  it('stops a woken agent before its next call once the background budget is used up', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 100, monthly: undefined });
    const provider: ScriptedModelProvider = new ScriptedModelProvider([
      scriptedCall('call-1', 'mail.read-message', { id: 'm1' }),
      scriptedText('Nothing to suggest.'),
    ]);

    await expect(bed.run(await bed.conversation('New mail', true), provider, AgentRunMode.Wake)).resolves.toBe(
      RunFinishReason.BudgetReached,
    );

    expect(provider.requests).toHaveLength(1);
    expect(bed.notifier.budget).toMatchObject({ today: { tokens: 120 }, isPaused: true });
  });

  it('never holds back what the user asks for, even past the background budget', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 1, monthly: undefined });
    await bed.run(await bed.conversation('New mail', true), new ScriptedModelProvider([]), AgentRunMode.Wake);

    await expect(
      bed.run(await bed.conversation('Hi'), new ScriptedModelProvider([scriptedText('Hello')]), AgentRunMode.Chat),
    ).resolves.toBe(RunFinishReason.Completed);
  });

  it('picks up after the step cap when run again, and finishes', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Loop');
    const provider: ScriptedModelProvider = new ScriptedModelProvider([
      ...[1, 2, 3, 4, 5].map((step: number) => scriptedCall(`call-${String(step)}`, 'mail.read-message', { id: 'm1' })),
      scriptedText('All read.'),
    ]);
    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.StepLimit);
    const finished: AgentEvent | undefined = bed.notifier.events.at(-1);
    expect(finished).toMatchObject({ kind: AgentEventKind.RunFinished, finish: RunFinishReason.StepLimit });
    expect((await bed.conversations.messages(id)).at(-1)?.role).toBe(ChatRole.Tool);

    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.Completed);

    const messages: ReadonlyArray<ChatMessage> = await bed.conversations.messages(id);
    expect(messages.filter((message: ChatMessage): boolean => message.role === ChatRole.User)).toHaveLength(1);
    expect(messages.at(-1)?.text).toBe('All read.');
  });

  it('keeps the part of an answer that arrived before a failure, marked as cut short', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Tell me a story');
    const failing: FailingProvider = new FailingProvider('Once upon', new ProviderError('Boom', 500));
    await expect(bed.run(id, failing, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.Failed);

    const messages: ReadonlyArray<ChatMessage> = await bed.conversations.messages(id);
    expect(messages.at(-1)).toMatchObject({ role: ChatRole.Assistant, text: 'Once upon', incomplete: true });
    expect(bed.notifier.events.at(-1)).toMatchObject({
      kind: AgentEventKind.RunFinished,
      finish: RunFinishReason.Failed,
      text: 'The AI service is having trouble. Try again in a moment.',
    });
  });

  it('keeps a stopped answer, and never sends a cut-short answer back to the model', async (): Promise<void> => {
    const id: ConversationId = await bed.conversation('Tell me a story');
    const controller: AbortController = new AbortController();
    const stopping: FailingProvider = new FailingProvider(
      'Once upon',
      new DOMException('The run was stopped.', 'AbortError'),
      controller,
    );
    await expect(bed.run(id, stopping, AgentRunMode.Chat, controller.signal)).resolves.toBe(RunFinishReason.Stopped);
    expect((await bed.conversations.messages(id)).at(-1)).toMatchObject({ text: 'Once upon', incomplete: true });

    const provider: ScriptedModelProvider = new ScriptedModelProvider([scriptedText('Once upon a time.')]);
    await expect(bed.run(id, provider, AgentRunMode.Chat)).resolves.toBe(RunFinishReason.Completed);

    // Only the question goes back (with its [Sent …] line), not the cut-short answer.
    const sent: ReadonlyArray<ChatMessage> = provider.requests[0]?.messages ?? [];
    expect(sent.map((message: ChatMessage): ChatRole => message.role)).toEqual([ChatRole.User]);
    expect(sent[0]?.text).toMatch(/Tell me a story$/);
  });

  it('records usage per agent and model, with an estimated cost', async (): Promise<void> => {
    await bed.run(await bed.conversation('Hi'), new ScriptedModelProvider([scriptedText('Hello')]), AgentRunMode.Chat);
    await expect(bed.usage.list(1)).resolves.toEqual([
      expect.objectContaining({ model: 'claude-opus-5-5', inputTokens: 100, outputTokens: 20, costIsEstimate: true }),
    ]);
  });

  describe('knows the date', (): void => {
    it('starts each user message with when it was sent, and keeps the system prompt free of it', async (): Promise<void> => {
      bed.clock.moveTo('Europe/London');
      const provider: ScriptedModelProvider = new ScriptedModelProvider([scriptedText('Hi')]);

      await bed.run(await bed.conversation('What day is it?'), provider, AgentRunMode.Chat);

      expect(provider.requests[0]?.messages[0]?.text).toBe(
        '[Sent Friday 20 November 2026 (2026-11-20), 09:00, Europe/London (UTC+00:00)]\nWhat day is it?',
      );
      expect(provider.requests[0]?.system).not.toContain('2026');
    });

    it('adds a to-do for tomorrow in the user’s own time zone', async (): Promise<void> => {
      // 12:00 UTC on Friday 20 November is already 01:00 on Saturday in Auckland.
      bed.clock.advance(3 * 60 * 60 * 1000);
      bed.clock.moveTo('Pacific/Auckland');
      await bed.policies.set('todos.create-todo', ActionPolicy.Allow);
      const model: TomorrowModel = new TomorrowModel();

      await bed.run(await bed.conversation('Add a to-do for tomorrow: buy milk'), model, AgentRunMode.Chat);

      expect(bed.createdTodos).toEqual([{ title: 'Buy milk', due: '2026-11-22' }]);
    });

    it('keeps earlier messages word for word as the conversation goes on', async (): Promise<void> => {
      const id: ConversationId = await bed.conversation('Hello');
      const provider: ScriptedModelProvider = new ScriptedModelProvider([scriptedText('Hi'), scriptedText('Fine')]);
      await bed.run(id, provider, AgentRunMode.Chat);
      bed.clock.advance(2 * 24 * 60 * 60 * 1000);
      await bed.conversations.append(id, {
        role: ChatRole.User,
        text: 'And now?',
        toolCalls: [],
        toolResults: [],
        replay: undefined,
        at: bed.clock.now().toISOString(),
      });

      await bed.run(id, provider, AgentRunMode.Chat);

      const [first, second] = provider.requests;
      expect(second?.messages.slice(0, first?.messages.length)).toEqual(first?.messages);
      expect(second?.messages.at(-1)?.text).toContain('Sunday 22 November 2026');
    });
  });
});
