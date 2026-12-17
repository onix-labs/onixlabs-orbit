import { TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { AgentEvent } from '@shared/ai/agent-event';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentEventListener } from '@shared/ai/agent-event-listener';
import type { BranchConversationRequest } from '@shared/ai/branch-conversation-request';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationRequest } from '@shared/ai/conversation-request';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { describe, expect, it, vi } from 'vitest';

import { PrivateTestWindow } from '../../../../../testing/private-test-window';
import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PrivateWindow } from '../../../core/platform/private-window';
import { PreviewAi } from '../../../core/platform/preview-ai';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { ChatStore } from './chat-store';
import type { TranscriptItem } from './transcript-item';
import { UnfinishedReason } from './unfinished-reason';

function message(role: ChatRole, text: string, incomplete: boolean = false): ChatMessage {
  return { role, text, toolCalls: [], toolResults: [], replay: undefined, at: '', incomplete };
}

// The preview agent, with the saved conversation and the run's events in the test's hands, so it
// can stop at its step limit or fail as a real one would.
class ScriptedAi extends PreviewAi {
  public saved: ReadonlyArray<ChatMessage> = [];
  public readonly continued: Array<ConversationId> = [];
  public readonly branched: Array<BranchConversationRequest> = [];
  private listener: AgentEventListener | undefined = undefined;

  public override onAgentEvent(listener: AgentEventListener): Unsubscribe {
    this.listener = listener;
    return super.onAgentEvent(listener);
  }

  public override async getConversation(request: ConversationRequest): Promise<Conversation> {
    const conversation: Conversation = await super.getConversation(request);
    return { ...conversation, messages: this.saved };
  }

  public override async continueRun(request: ConversationRequest): Promise<boolean> {
    this.continued.push(request.conversationId);
    return Promise.resolve(true);
  }

  public override async branchConversation(request: BranchConversationRequest): Promise<SendMessageResult> {
    this.branched.push(request);
    return super.branchConversation(request);
  }

  public play(conversationId: ConversationId, events: ReadonlyArray<Partial<AgentEvent>>): void {
    for (const event of events) {
      this.listener?.({
        conversationId,
        kind: AgentEventKind.Text,
        text: '',
        toolCall: undefined,
        toolResult: undefined,
        finish: undefined,
        ...event,
      });
    }
  }
}

class ScriptedBridge extends PreviewOrbitBridge {
  public override readonly ai: ScriptedAi = new ScriptedAi();
}

async function settle(): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

function lines(store: ChatStore): ReadonlyArray<string> {
  return store
    .transcript()
    .map((item: TranscriptItem): string => `${item.kind}:${item.text || (item.call?.name ?? '')}`);
}

describe('ChatStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: ChatStore;

  async function create(): Promise<void> {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [ChatStore, { provide: OrbitBridge, useValue: bridge }] });
    store = TestBed.inject(ChatStore);
    await store.start(OrbitPartName.Mail);
  }

  it('sends a message and shows the streamed answer, then the saved one', async (): Promise<void> => {
    await create();
    await store.send('Hello');
    await settle();
    expect(store.running()).toBe(false);
    expect(lines(store)).toEqual([
      'user:Hello',
      'assistant:You asked the Email agent: “Hello”. This is the preview agent; connect a real AI in Assistant settings.',
    ]);
    expect(store.conversations()).toHaveLength(1);
    expect(store.isShortened()).toBe(false);
  });

  describe('in a private window', (): void => {
    async function createPrivate(): Promise<void> {
      bridge = new PreviewOrbitBridge();
      TestBed.configureTestingModule({
        providers: [
          ChatStore,
          { provide: OrbitBridge, useValue: bridge },
          { provide: PrivateWindow, useClass: PrivateTestWindow },
        ],
      });
      store = TestBed.inject(ChatStore);
      await store.start(OrbitPartName.Browser);
    }

    it('starts conversations that are not saved, and discards them when it goes', async (): Promise<void> => {
      await createPrivate();
      const sent: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.ai, 'sendMessage');
      const removed: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.ai, 'deleteConversation');

      await store.send('Hello');
      await settle();

      expect(store.isPrivate).toBe(true);
      expect(sent).toHaveBeenCalledWith(expect.objectContaining({ isPrivate: true }));
      expect(lines(store)[0]).toBe('user:Hello');
      expect(store.conversations()).toEqual([]);
      const id: ConversationId | undefined = store.conversationId();

      TestBed.resetTestingModule();

      expect(removed).toHaveBeenCalledWith({ conversationId: id });
    });

    it('discards them when the window closes', async (): Promise<void> => {
      await createPrivate();
      const removed: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.ai, 'deleteConversation');
      await store.send('Hello');
      await settle();

      window.dispatchEvent(new Event('pagehide'));

      expect(removed).toHaveBeenCalledTimes(1);
    });
  });

  it('starts saved conversations in an ordinary window', async (): Promise<void> => {
    await create();
    const sent: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.ai, 'sendMessage');

    await store.send('Hello');

    expect(store.isPrivate).toBe(false);
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ isPrivate: false }));
  });

  it('answers with the agent’s model until another is picked for the conversation', async (): Promise<void> => {
    await create();
    expect(store.model()).toBe('preview');
    expect(store.modelOptions().map((option: { value: string }): string => option.value)).toEqual([
      'preview',
      'preview-large',
    ]);

    store.chooseModel('preview-large');
    await store.send('Hello');
    await settle();

    const id: ConversationId | undefined = store.conversations()[0]?.id;
    expect(store.conversations()[0]?.model).toBe('preview-large');
    store.newConversation();
    expect(store.model()).toBe('preview');
    if (id === undefined) {
      throw new Error('No conversation.');
    }
    await store.open(id);
    expect(store.model()).toBe('preview-large');
  });

  it('shows a tool call waiting for approval, then its result', async (): Promise<void> => {
    await create();
    await store.send('Remind me to buy milk');
    await settle();
    expect(store.running()).toBe(true);
    expect(lines(store)).toContain('tool:todos.create-todo');
    const approval: ApprovalRequest | undefined = (await bridge.ai.listApprovals())[0];
    expect(approval?.actionName).toBe('todos.create-todo');
    if (approval !== undefined) {
      await bridge.ai.answerApproval({ id: approval.id, decision: ApprovalDecision.ApproveOnce });
    }
    await settle();
    expect(store.running()).toBe(false);
    expect(lines(store).at(-1)).toBe('assistant:Added it to your to-dos.');
  });

  describe('when a run does not finish', (): void => {
    let scripted: ScriptedBridge;
    let id: ConversationId;

    async function createScripted(): Promise<void> {
      scripted = new ScriptedBridge();
      TestBed.configureTestingModule({ providers: [ChatStore, { provide: OrbitBridge, useValue: scripted }] });
      store = TestBed.inject(ChatStore);
      await store.start(OrbitPartName.Mail);
      await store.send('Read everything');
      await settle();
      const open: ConversationId | undefined = store.conversationId();
      if (open === undefined) {
        throw new Error('No conversation was opened.');
      }
      id = open;
    }

    it('says what the agent is doing while it works', async (): Promise<void> => {
      await createScripted();
      scripted.ai.play(id, [{ kind: AgentEventKind.RunStarted }]);
      expect(store.activity()).toBe('Thinking…');
      scripted.ai.play(id, [
        { kind: AgentEventKind.ToolStarted, toolCall: { id: 'c1', name: 'mail.list-messages', input: {} } },
      ]);
      expect(store.activity()).toBe('Reading your mail…');
      scripted.ai.play(id, [{ kind: AgentEventKind.Text, text: 'Here' }]);
      expect(store.activity()).toBe('Writing…');
    });

    it('offers to continue after the step limit, and continues in the same conversation', async (): Promise<void> => {
      await createScripted();
      scripted.ai.saved = [
        message(ChatRole.User, 'Read everything'),
        { ...message(ChatRole.Assistant, ''), toolCalls: [{ id: 'c1', name: 'mail.list-messages', input: {} }] },
        {
          ...message(ChatRole.Tool, ''),
          toolResults: [
            {
              callId: 'c1',
              name: 'mail.list-messages',
              status: ToolCallStatus.Succeeded,
              content: '[]',
              output: '[]',
              untrusted: false,
            },
          ],
        },
      ];
      scripted.ai.play(id, [
        { kind: AgentEventKind.RunStarted },
        { kind: AgentEventKind.RunFinished, finish: RunFinishReason.StepLimit },
      ]);
      await settle();

      expect(store.unfinished()).toBe(UnfinishedReason.StepLimit);
      expect(store.error()).toBe('');

      await store.resume();

      expect(scripted.ai.continued).toEqual([id]);
    });

    it('keeps a partial answer after a failure, marked as incomplete, with the reason', async (): Promise<void> => {
      await createScripted();
      scripted.ai.saved = [message(ChatRole.User, 'Read everything'), message(ChatRole.Assistant, 'I started', true)];
      scripted.ai.play(id, [
        { kind: AgentEventKind.RunStarted },
        { kind: AgentEventKind.Text, text: 'I started' },
        { kind: AgentEventKind.RunFinished, finish: RunFinishReason.Failed, text: 'The AI account is out of credit.' },
      ]);
      await settle();

      expect(store.transcript().at(-1)).toMatchObject({ text: 'I started', incomplete: true });
      expect(store.unfinished()).toBe(UnfinishedReason.Failed);
      expect(store.error()).toBe('The AI account is out of credit.');
      expect(store.lastAnswerKey()).toBe(store.transcript().at(-1)?.key);
    });

    it('asks a reworded question in a new conversation', async (): Promise<void> => {
      await createScripted();
      scripted.ai.saved = [message(ChatRole.User, 'Read everything'), message(ChatRole.Assistant, 'Done.')];
      await store.open(id);

      await store.branch(0, 'Read the newest');
      await settle();

      expect(scripted.ai.branched).toEqual([{ conversationId: id, messageIndex: 0, text: 'Read the newest' }]);
      expect(store.conversationId()).not.toBe(id);
    });

    it('tries the last question again', async (): Promise<void> => {
      await createScripted();
      scripted.ai.saved = [message(ChatRole.User, 'Read everything'), message(ChatRole.Assistant, 'Done.')];
      await store.open(id);

      await store.tryAgain();

      expect(scripted.ai.branched).toEqual([{ conversationId: id, messageIndex: 0, text: 'Read everything' }]);
    });
  });
});
