import { computed, Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentEvent } from '@shared/ai/agent-event';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { applyAgentEvent } from './apply-agent-event';
import { buildTranscript } from './build-transcript';
import type { LiveRun } from './live-run';
import type { TranscriptItem } from './transcript-item';

/**
 * One window's view of the assistant: which agent, its conversations, and the open one, with what
 * the agent is doing right now streamed in. Runs are followed for every conversation, so an answer
 * that starts before the window learns its conversation's id is not lost.
 */
@Injectable()
export class ChatStore implements OnDestroy {
  private readonly part: WritableSignal<OrbitPartName> = signal<OrbitPartName>(OrbitPartName.Browser);
  private readonly agentList: WritableSignal<ReadonlyArray<AgentSummary>> = signal<ReadonlyArray<AgentSummary>>([]);
  private readonly list: WritableSignal<ReadonlyArray<ConversationSummary>> = signal<
    ReadonlyArray<ConversationSummary>
  >([]);
  private readonly openId: WritableSignal<ConversationId | undefined> = signal<ConversationId | undefined>(undefined);
  private readonly saved: WritableSignal<ReadonlyArray<ChatMessage>> = signal<ReadonlyArray<ChatMessage>>([]);
  private readonly live: WritableSignal<ReadonlyMap<ConversationId, LiveRun>> = signal<
    ReadonlyMap<ConversationId, LiveRun>
  >(new Map<ConversationId, LiveRun>());
  private readonly failure: WritableSignal<string> = signal<string>('');
  private unsubscribe: Unsubscribe | undefined = undefined;

  public readonly agentPart: Signal<OrbitPartName> = this.part.asReadonly();
  public readonly agents: Signal<ReadonlyArray<AgentSummary>> = this.agentList.asReadonly();
  public readonly conversations: Signal<ReadonlyArray<ConversationSummary>> = this.list.asReadonly();
  public readonly conversationId: Signal<ConversationId | undefined> = this.openId.asReadonly();
  public readonly agent: Signal<AgentSummary | undefined> = computed<AgentSummary | undefined>(
    (): AgentSummary | undefined => this.agentList().find((agent: AgentSummary): boolean => agent.part === this.part()),
  );
  public readonly canChat: Signal<boolean> = computed<boolean>((): boolean => {
    const agent: AgentSummary | undefined = this.agent();
    return agent !== undefined && agent.enabled && agent.connectionId !== undefined;
  });
  private readonly run: Signal<LiveRun | undefined> = computed<LiveRun | undefined>((): LiveRun | undefined => {
    const id: ConversationId | undefined = this.openId();
    return id === undefined ? undefined : this.live().get(id);
  });
  public readonly running: Signal<boolean> = computed<boolean>((): boolean => this.run()?.running ?? false);
  public readonly error: Signal<string> = computed<string>((): string => this.failure() || (this.run()?.error ?? ''));
  public readonly transcript: Signal<ReadonlyArray<TranscriptItem>> = computed<ReadonlyArray<TranscriptItem>>(
    (): ReadonlyArray<TranscriptItem> => [...buildTranscript(this.saved()), ...(this.run()?.items ?? [])],
  );

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(part: OrbitPartName): Promise<void> {
    this.unsubscribe ??= this.bridge.ai.onAgentEvent((event: AgentEvent): void => {
      void this.follow(event);
    });
    this.agentList.set(await this.bridge.ai.listAgents());
    await this.selectAgent(part);
  }

  public async selectAgent(part: OrbitPartName): Promise<void> {
    this.part.set(part);
    this.newConversation();
    await this.refreshList();
  }

  public newConversation(): void {
    this.openId.set(undefined);
    this.saved.set([]);
    this.failure.set('');
  }

  public async open(id: ConversationId): Promise<void> {
    this.openId.set(id);
    this.failure.set('');
    const conversation: Conversation = await this.bridge.ai.getConversation({ conversationId: id });
    this.saved.set(conversation.messages);
  }

  /**
   * Asks the open conversation's agent something, or starts a conversation.
   * @param text The question.
   * @param attached What the user is looking at, when the question is about it.
   */
  public async send(text: string, attached?: AttachedItem): Promise<void> {
    const trimmed: string = text.trim();
    if (trimmed === '' || this.running()) {
      return;
    }
    this.failure.set('');
    // Shown at once; the saved copy replaces it when the run ends.
    this.saved.update((messages: ReadonlyArray<ChatMessage>): ReadonlyArray<ChatMessage> => [
      ...messages,
      {
        role: ChatRole.User,
        text: trimmed,
        toolCalls: [],
        toolResults: [],
        replay: undefined,
        at: new Date().toISOString(),
        // Shown as its chip until the saved copy, with what was read, replaces it.
        attachment: attached === undefined ? undefined : { kind: attached.kind, title: attached.title, content: '' },
      },
    ]);
    try {
      const result: SendMessageResult = await this.bridge.ai.sendMessage({
        conversationId: this.openId(),
        agent: this.part(),
        text: trimmed,
        attached,
      });
      this.openId.set(result.conversationId);
      await this.refreshList();
    } catch {
      this.failure.set(
        attached === undefined
          ? 'The agent could not start. Check its connection in Assistant settings.'
          : `The agent could not start, or “${attached.title}” could not be read. Check that it is still open.`,
      );
    }
  }

  public async stop(): Promise<void> {
    const id: ConversationId | undefined = this.openId();
    if (id !== undefined) {
      await this.bridge.ai.stopRun({ conversationId: id });
    }
  }

  public async remove(id: ConversationId): Promise<void> {
    if (await this.bridge.ai.deleteConversation({ conversationId: id })) {
      if (this.openId() === id) {
        this.newConversation();
      }
      await this.refreshList();
    }
  }

  public ngOnDestroy(): void {
    this.unsubscribe?.();
  }

  private async follow(event: AgentEvent): Promise<void> {
    this.live.update((runs: ReadonlyMap<ConversationId, LiveRun>): ReadonlyMap<ConversationId, LiveRun> => {
      const next: Map<ConversationId, LiveRun> = new Map<ConversationId, LiveRun>(runs);
      next.set(event.conversationId, applyAgentEvent(runs.get(event.conversationId), event));
      return next;
    });
    if (event.kind === AgentEventKind.RunStarted) {
      await this.refreshList();
    }
    if (event.kind !== AgentEventKind.RunFinished) {
      return;
    }
    if (event.conversationId === this.openId()) {
      const conversation: Conversation = await this.bridge.ai.getConversation({ conversationId: event.conversationId });
      this.saved.set(conversation.messages);
    }
    const error: string = this.live().get(event.conversationId)?.error ?? '';
    this.live.update((runs: ReadonlyMap<ConversationId, LiveRun>): ReadonlyMap<ConversationId, LiveRun> => {
      const next: Map<ConversationId, LiveRun> = new Map<ConversationId, LiveRun>(runs);
      if (error === '') {
        next.delete(event.conversationId);
      } else {
        next.set(event.conversationId, { items: [], running: false, error });
      }
      return next;
    });
    await this.refreshList();
  }

  private async refreshList(): Promise<void> {
    this.list.set(await this.bridge.ai.listConversations({ agent: this.part() }));
  }
}
