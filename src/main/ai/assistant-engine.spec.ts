import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActionPolicy } from '@shared/ai/action-policy';
import { ActivityDecision } from '@shared/ai/activity-decision';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentEvent } from '@shared/ai/agent-event';
import type { AiConnection } from '@shared/ai/ai-connection';
import { AiPreset } from '@shared/ai/ai-preset';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ConversationId } from '@shared/ai/conversation-id';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { Suggestion } from '@shared/ai/suggestion';
import { SuggestionStatus } from '@shared/ai/suggestion-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { AgentDirectory } from './agents/agent-directory';
import { AgentSettingsStore } from './agents/agent-settings-store';
import { AiSetupError } from './ai-setup-error';
import { AssistantEngine } from './assistant-engine';
import { ConnectionService } from './connections/connection-service';
import { ConnectionStore } from './connections/connection-store';
import type { StoredConnection } from './connections/stored-connection';
import type { ModelProvider } from './providers/model-provider';
import { ModelProviderFactory } from './providers/model-provider-factory';
import { AiTestBed } from './testing/ai-test-bed';
import { ScriptedModelProvider } from './testing/scripted-model-provider';
import { scriptedCall } from './testing/scripted-call';
import { scriptedText } from './testing/scripted-text';
import { waitUntil } from './testing/wait-until';

class OneProviderFactory extends ModelProviderFactory {
  public provider: ModelProvider = new ScriptedModelProvider([]);

  public create(_connection: StoredConnection): ModelProvider {
    return this.provider;
  }
}

describe('AssistantEngine', (): void => {
  let bed: AiTestBed;
  let factory: OneProviderFactory;
  let agents: AgentDirectory;
  let engine: AssistantEngine;
  let connection: AiConnection;

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
    factory = new OneProviderFactory();
    const connections: ConnectionService = new ConnectionService(
      new ConnectionStore(bed.database),
      bed.secrets,
      factory,
      bed.ids,
      bed.clock,
    );
    agents = new AgentDirectory(new AgentSettingsStore(bed.database), connections);
    engine = new AssistantEngine(
      agents,
      bed.loop,
      bed.conversations,
      bed.suggestions,
      bed.registry,
      bed.gate,
      bed.activity,
      bed.notifier,
      bed.ids,
      bed.clock,
      bed.logger,
    );
    connection = await connections.add({
      preset: AiPreset.Ollama,
      label: 'Ollama',
      baseUrl: 'http://127.0.0.1:11434',
      apiKey: undefined,
      models: ['llama3.2:3b'],
      defaultModel: 'llama3.2:3b',
    });
    await agents.offerConnection(connection.id);
  });

  function finished(): boolean {
    return bed.notifier.events.some((event: AgentEvent): boolean => event.kind === AgentEventKind.RunFinished);
  }

  it('runs an agent only once it is switched on', async (): Promise<void> => {
    await expect(
      engine.send({ conversationId: undefined, agent: OrbitPartName.Mail, text: 'Hi' }),
    ).rejects.toBeInstanceOf(AiSetupError);
    await agents.update({ part: OrbitPartName.Mail, enabled: true, connectionId: connection.id, model: undefined });
    factory.provider = new ScriptedModelProvider([scriptedText('Hello!')]);
    const id: ConversationId = await engine.send({ conversationId: undefined, agent: OrbitPartName.Mail, text: 'Hi' });
    await waitUntil(finished);
    const listed: ReadonlyArray<ConversationSummary> = await engine.list(OrbitPartName.Mail);
    expect(listed).toEqual([
      expect.objectContaining({ id, title: 'Hi', origin: ConversationOrigin.Chat, isRunning: false }),
    ]);
    expect((await engine.get(id)).messages.map((message: { text: string }): string => message.text)).toEqual([
      'Hi',
      'Hello!',
    ]);
  });

  it('lets an agent stopped at its step limit continue where it left off', async (): Promise<void> => {
    await agents.update({ part: OrbitPartName.Mail, enabled: true, connectionId: connection.id, model: undefined });
    factory.provider = new ScriptedModelProvider([
      ...[1, 2, 3, 4].map((step: number) => scriptedCall(`call-${String(step)}`, 'mail.read-message', { id: 'm1' })),
      scriptedText('Read them all.'),
    ]);
    const id: ConversationId = await engine.send({ conversationId: undefined, agent: OrbitPartName.Mail, text: 'Go' });
    await waitUntil(finished);
    expect(bed.notifier.events.at(-1)?.finish).toBe(RunFinishReason.StepLimit);
    bed.notifier.events.length = 0;

    await engine.resume(id);
    await waitUntil(finished);

    expect(bed.notifier.events.at(-1)?.finish).toBe(RunFinishReason.Completed);
    const messages: ReadonlyArray<ChatMessage> = (await engine.get(id)).messages;
    expect(messages.filter((message: ChatMessage): boolean => message.role === ChatRole.User)).toHaveLength(1);
    expect(messages.at(-1)?.text).toBe('Read them all.');
  });

  it('asks again from an earlier question in a new conversation, leaving the first as it was', async (): Promise<void> => {
    await agents.update({ part: OrbitPartName.Mail, enabled: true, connectionId: connection.id, model: undefined });
    factory.provider = new ScriptedModelProvider([
      scriptedText('First answer.'),
      scriptedText('Second answer.'),
      scriptedText('Reworded answer.'),
    ]);
    const id: ConversationId = await engine.send({ conversationId: undefined, agent: OrbitPartName.Mail, text: 'One' });
    await waitUntil(finished);
    bed.notifier.events.length = 0;
    await engine.send({ conversationId: id, agent: OrbitPartName.Mail, text: 'Two' });
    await waitUntil(finished);
    bed.notifier.events.length = 0;

    const branched: ConversationId = await engine.branch({ conversationId: id, messageIndex: 2, text: 'Two, again' });
    await waitUntil(finished);

    const texts: (messages: ReadonlyArray<ChatMessage>) => ReadonlyArray<string> = (
      messages: ReadonlyArray<ChatMessage>,
    ): ReadonlyArray<string> => messages.map((message: ChatMessage): string => message.text);
    expect(branched).not.toBe(id);
    expect(texts((await engine.get(branched)).messages)).toEqual([
      'One',
      'First answer.',
      'Two, again',
      'Reworded answer.',
    ]);
    expect(texts((await engine.get(id)).messages)).toEqual(['One', 'First answer.', 'Two', 'Second answer.']);
    expect((await engine.get(branched)).summary.title).toBe('One');
    await expect(engine.branch({ conversationId: id, messageIndex: 1, text: 'Not a question' })).rejects.toBeInstanceOf(
      AiSetupError,
    );
  });

  it('wakes an agent into a suggestion that goes through the gate when accepted', async (): Promise<void> => {
    await agents.update({ part: OrbitPartName.Mail, enabled: true, connectionId: connection.id, model: undefined });
    // Even an action the user allows asks first when it comes from a suggestion.
    await bed.policies.set('calendar.add-event', ActionPolicy.Allow);
    factory.provider = new ScriptedModelProvider([
      scriptedCall('call-1', 'assistant.suggest', {
        subjectKey: 'invite-1',
        title: 'Add this to your calendar?',
        body: 'A Teams call with Sam.',
        actionName: 'calendar.add-event',
        actionInput: { title: 'Call with Sam', start: '2026-11-21T10:00:00Z' },
      }),
      scriptedText('One invitation.'),
    ]);
    await engine.wake(OrbitPartName.Mail, [
      {
        part: OrbitPartName.Mail,
        kind: 'mail.message-received',
        subjectKey: 'invite-1',
        summary: 'Sam: Teams call tomorrow',
        details: { body: 'Join on Teams' },
        occurredAt: '2026-11-20T09:00:00.000Z',
      },
    ]);
    await expect(engine.isKnown('invite-1')).resolves.toBe(true);
    const [suggestion] = await engine.listSuggestions(false);
    if (suggestion === undefined) {
      throw new Error('No suggestion was made.');
    }
    const asked: Array<ApprovalRequest> = [];
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      for (const approval of approvals) {
        asked.push(approval);
        bed.gate.answer({ id: approval.id, decision: ApprovalDecision.ApproveOnce });
      }
    };
    await expect(engine.accept(suggestion.id)).resolves.toMatchObject({ status: SuggestionStatus.Running });
    await waitUntil((): boolean => bed.ran.includes('calendar.add-event'));
    expect(asked[0]).toMatchObject({ actionName: 'calendar.add-event', followsUntrusted: true });
    await waitUntil((): boolean => bed.notifier.suggestions.length === 0);
    const [done] = await engine.listSuggestions(true);
    expect(done?.status).toBe(SuggestionStatus.Done);
    const log: ReadonlyArray<{ decision: ActivityDecision }> = await bed.activity.list({
      agent: OrbitPartName.Mail,
      decision: undefined,
      text: 'calendar',
      limit: 10,
    });
    expect(log.map((entry: { decision: ActivityDecision }): ActivityDecision => entry.decision)).toEqual([
      ActivityDecision.ApprovedOnce,
    ]);
  });

  it('never brings back a dismissed suggestion for the same thing', async (): Promise<void> => {
    const first: Suggestion | undefined = await bed.suggestions.propose({
      agent: OrbitPartName.Calendar,
      subjectKey: 'uid-123@example.com',
      title: 'Accept?',
      body: '',
      actionName: undefined,
      actionInput: undefined,
      conversationId: undefined,
    });
    if (first === undefined) {
      throw new Error('No suggestion was made.');
    }
    await expect(engine.dismiss(first.id)).resolves.toMatchObject({ status: SuggestionStatus.Dismissed });
    // The same invitation, now seen by the mail agent.
    await expect(
      bed.suggestions.propose({
        agent: OrbitPartName.Mail,
        subjectKey: 'uid-123@example.com',
        title: 'Add this to your calendar?',
        body: '',
        actionName: undefined,
        actionInput: undefined,
        conversationId: undefined,
      }),
    ).resolves.toBeUndefined();
    await expect(engine.listSuggestions(false)).resolves.toEqual([]);
  });
});
