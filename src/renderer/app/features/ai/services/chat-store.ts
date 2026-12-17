import { computed, Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentEvent } from '@shared/ai/agent-event';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { ChatAttachment } from '@shared/ai/chat-attachment';
import type { ChatFile } from '@shared/ai/chat-file';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { SelectOption } from '@pebble/components/select/select-option';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import { readsImages } from '@shared/ai/reads-images';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PrivateWindow } from '../../../core/platform/private-window';
import { applyAgentEvent } from './apply-agent-event';
import { buildTranscript } from './build-transcript';
import { describeToolActivity } from './describe-tool-activity';
import type { LiveRun } from './live-run';
import { ModelMenu } from './model-menu';
import type { TranscriptItem } from './transcript-item';
import { TranscriptItemKind } from './transcript-item-kind';
import { UnfinishedReason } from './unfinished-reason';

const unfinishedReasons: ReadonlyMap<RunFinishReason, UnfinishedReason> = new Map<RunFinishReason, UnfinishedReason>([
  [RunFinishReason.StepLimit, UnfinishedReason.StepLimit],
  [RunFinishReason.Stopped, UnfinishedReason.Stopped],
  [RunFinishReason.BudgetReached, UnfinishedReason.BudgetReached],
]);

function question(
  text: string,
  attachment: ChatAttachment | undefined,
  files: ReadonlyArray<ChatFile> | undefined,
): ChatMessage {
  return {
    role: ChatRole.User,
    text,
    toolCalls: [],
    toolResults: [],
    replay: undefined,
    at: new Date().toISOString(),
    attachment,
    files,
  };
}

/**
 * One window's view of the assistant: which agent, its conversations, and the open one, with what
 * the agent is doing right now streamed in. Runs are followed for every conversation, so an answer
 * that starts before the window learns its conversation's id is not lost.
 *
 * In a private window, the conversations it starts are private: the main process keeps them in
 * memory only, out of the list, and this store discards them when it goes (its panel or page
 * closing) or the window does.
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
  private readonly sending: WritableSignal<boolean> = signal<boolean>(false);
  /** The model the user picked for the next question, until another conversation is opened. */
  private readonly picked: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private unsubscribe: Unsubscribe | undefined = undefined;
  private stopWatchingClose: Unsubscribe | undefined = undefined;
  /** The private conversations this store started, to discard when it goes. */
  private readonly privateIds: Set<ConversationId> = new Set<ConversationId>();

  /** Whether this is a private window, whose conversations are never saved. */
  public readonly isPrivate: boolean;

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
  /** Whether any AI connection is set up; until one is, no agent can answer. */
  /** Whether the open conversation has grown long enough that its start is shortened when sent. */
  public readonly isShortened: Signal<boolean> = computed<boolean>(
    (): boolean =>
      this.list().find((summary: ConversationSummary): boolean => summary.id === this.openId())?.isShortened ?? false,
  );
  private readonly connection: Signal<AiConnection | undefined> = computed<AiConnection | undefined>(
    (): AiConnection | undefined => this.models.connection(this.agent()?.connectionId),
  );
  /** The name of the AI service the agent answers through, if it has one. */
  public readonly connectionLabel: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined => this.connection()?.label,
  );
  /** Whether the agent's service can look at pictures, so pictures can be added to a question. */
  public readonly readsImages: Signal<boolean> = computed<boolean>((): boolean => {
    const connection: AiConnection | undefined = this.connection();
    return connection !== undefined && readsImages(connection.preset);
  });
  /** The agent's own model, which a conversation uses unless another is picked for it. */
  public readonly agentModel: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined => this.agent()?.model ?? this.connection()?.defaultModel,
  );
  /** The model the open conversation answers with. */
  public readonly model: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined =>
      this.picked() ??
      this.list().find((summary: ConversationSummary): boolean => summary.id === this.openId())?.model ??
      this.agentModel(),
  );
  /** The models the agent's connection offers, with their prices. */
  public readonly modelOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => this.models.options(this.agent()?.connectionId),
  );
  private readonly run: Signal<LiveRun | undefined> = computed<LiveRun | undefined>((): LiveRun | undefined => {
    const id: ConversationId | undefined = this.openId();
    return id === undefined ? undefined : this.live().get(id);
  });
  public readonly running: Signal<boolean> = computed<boolean>((): boolean => {
    const id: ConversationId | undefined = this.openId();
    // A run this window did not see start (another window's, or a woken agent's) shows in the list.
    const listed: boolean =
      this.list().find((conversation: ConversationSummary): boolean => conversation.id === id)?.isRunning ?? false;
    return this.run()?.running ?? listed;
  });
  public readonly error: Signal<string> = computed<string>((): string => this.failure() || (this.run()?.error ?? ''));
  public readonly transcript: Signal<ReadonlyArray<TranscriptItem>> = computed<ReadonlyArray<TranscriptItem>>(
    (): ReadonlyArray<TranscriptItem> => [...buildTranscript(this.saved()), ...(this.run()?.items ?? [])],
  );
  /** Why the last answer is unfinished, when it is and the agent could go on. */
  public readonly unfinished: Signal<UnfinishedReason | undefined> = computed<UnfinishedReason | undefined>(
    (): UnfinishedReason | undefined => {
      if (this.running() || this.sending() || this.openId() === undefined) {
        return undefined;
      }
      const finish: RunFinishReason | undefined = this.run()?.finish;
      if (finish === RunFinishReason.Failed) {
        return UnfinishedReason.Failed;
      }
      const last: ChatMessage | undefined = this.saved().at(-1);
      // An answer is finished when the agent's last word is a whole answer, not a tool's result.
      if (last === undefined || (last.role === ChatRole.Assistant && last.incomplete !== true)) {
        return undefined;
      }
      return (
        unfinishedReasons.get(finish ?? RunFinishReason.Completed) ??
        (last.incomplete === true ? UnfinishedReason.Stopped : UnfinishedReason.Unknown)
      );
    },
  );
  /** The agent's last answer, which can be tried again, when it is finished. */
  public readonly lastAnswerKey: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    if (this.running() || this.sending()) {
      return undefined;
    }
    const last: TranscriptItem | undefined = this.transcript()
      .filter((item: TranscriptItem): boolean => item.kind !== TranscriptItemKind.Tool)
      .at(-1);
    return last?.kind === TranscriptItemKind.Assistant ? last.key : undefined;
  });
  /** What the agent is doing right now, in a few words, while it runs. */
  public readonly activity: Signal<string> = computed<string>((): string => {
    if (!this.running()) {
      return '';
    }
    const last: TranscriptItem | undefined = this.run()?.items.at(-1);
    if (last?.call !== undefined && last.result === undefined) {
      return describeToolActivity(last.call.name);
    }
    return last?.kind === TranscriptItemKind.Assistant ? 'Writing…' : 'Thinking…';
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly models: ModelMenu,
    privateWindow: PrivateWindow,
  ) {
    this.isPrivate = privateWindow.isPrivate;
    if (this.isPrivate) {
      this.stopWatchingClose = privateWindow.onClosing((): void => {
        this.discardPrivate();
      });
    }
  }

  public async start(part: OrbitPartName): Promise<void> {
    this.unsubscribe ??= this.bridge.ai.onAgentEvent((event: AgentEvent): void => {
      void this.follow(event);
    });
    await this.reloadAgents();
    await this.selectAgent(part);
  }

  /** Reads the agents and their connections again, after they were set up or changed. */
  public async reloadAgents(): Promise<void> {
    const [agents] = await Promise.all([this.bridge.ai.listAgents(), this.models.load()]);
    this.agentList.set(agents);
  }

  /**
   * Picks the model the open conversation (or the next new one) answers with from now on.
   * @param model One of the models the agent's connection offers.
   */
  public chooseModel(model: string): void {
    this.picked.set(model);
  }

  /**
   * Asks the agent's service which models it offers now, so a new model can be picked.
   * @returns Returns what the service said, or `undefined` when the agent has no connection.
   */
  public async refreshModels(): Promise<ConnectionTestResult | undefined> {
    const connection: AiConnection | undefined = this.connection();
    return connection === undefined ? undefined : this.models.refresh(connection.id);
  }

  public async selectAgent(part: OrbitPartName): Promise<void> {
    this.part.set(part);
    this.newConversation();
    await this.refreshList();
  }

  public newConversation(): void {
    this.picked.set(undefined);
    this.openId.set(undefined);
    this.saved.set([]);
    this.failure.set('');
  }

  public async open(id: ConversationId): Promise<void> {
    this.picked.set(undefined);
    this.openId.set(id);
    this.failure.set('');
    const conversation: Conversation = await this.bridge.ai.getConversation({ conversationId: id });
    this.saved.set(conversation.messages);
  }

  /**
   * Asks the open conversation's agent something, or starts a conversation.
   * @param text The question.
   * @param attached What the user is looking at, when the question is about it.
   * @param files Pictures and text files the user added to the question.
   */
  public async send(text: string, attached?: AttachedItem, files?: ReadonlyArray<ChatFile>): Promise<void> {
    const trimmed: string = text.trim();
    if (trimmed === '' || this.running()) {
      return;
    }
    this.failure.set('');
    // Shown at once; the saved copy replaces it when the run ends.
    this.saved.update((messages: ReadonlyArray<ChatMessage>): ReadonlyArray<ChatMessage> => [
      ...messages,
      // Shown as its chip until the saved copy, with what was read, replaces it.
      question(
        trimmed,
        attached === undefined ? undefined : { kind: attached.kind, title: attached.title, content: '' },
        files,
      ),
    ]);
    await this.starting(
      async (): Promise<void> => {
        const result: SendMessageResult = await this.bridge.ai.sendMessage({
          conversationId: this.openId(),
          agent: this.part(),
          text: trimmed,
          attached,
          files,
          model: this.picked(),
          isPrivate: this.isPrivate,
        });
        this.keepTrackOf(result.conversationId);
        this.openId.set(result.conversationId);
      },
      attached === undefined
        ? files === undefined
          ? undefined
          : 'The agent could not start, or the files could not be sent. Check its connection in Assistant settings.'
        : `The agent could not start, or “${attached.title}” could not be read. Check that it is still open.`,
    );
  }

  /** Lets the agent go on where it stopped: its step limit, a stop, or a failure. */
  public async resume(): Promise<void> {
    const id: ConversationId | undefined = this.openId();
    if (id === undefined || this.running()) {
      return;
    }
    this.failure.set('');
    await this.starting(async (): Promise<void> => {
      await this.bridge.ai.continueRun({ conversationId: id });
    });
  }

  /**
   * Asks again from one of the user's questions, perhaps reworded, in a new conversation that
   * starts with everything before it. The conversation it came from stays as it was.
   * @param messageIndex The question's place among the conversation's messages.
   * @param text What to ask.
   */
  public async branch(messageIndex: number, text: string): Promise<void> {
    const id: ConversationId | undefined = this.openId();
    const trimmed: string = text.trim();
    if (id === undefined || trimmed === '' || this.running()) {
      return;
    }
    this.failure.set('');
    const earlier: ReadonlyArray<ChatMessage> = this.saved().slice(0, messageIndex);
    // The question keeps what was attached to it; the engine carries the same across.
    const attachment: ChatAttachment | undefined = this.saved()[messageIndex]?.attachment;
    const files: ReadonlyArray<ChatFile> | undefined = this.saved()[messageIndex]?.files;
    await this.starting(async (): Promise<void> => {
      const result: SendMessageResult = await this.bridge.ai.branchConversation({
        conversationId: id,
        messageIndex,
        text: trimmed,
        model: this.picked(),
      });
      this.keepTrackOf(result.conversationId);
      this.openId.set(result.conversationId);
      this.saved.set([...earlier, question(trimmed, attachment, files)]);
    });
  }

  /** Asks the last question again, in a new conversation. */
  public async tryAgain(): Promise<void> {
    const last: TranscriptItem | undefined = buildTranscript(this.saved())
      .filter((item: TranscriptItem): boolean => item.messageIndex !== undefined)
      .at(-1);
    if (last?.messageIndex !== undefined) {
      await this.branch(last.messageIndex, last.text);
    }
  }

  public async copy(text: string): Promise<void> {
    await this.bridge.app.copyText({ text });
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
    this.stopWatchingClose?.();
    this.discardPrivate();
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
    // The saved conversation now holds what the run did; only why it ended is kept.
    const error: string = this.live().get(event.conversationId)?.error ?? '';
    this.live.update((runs: ReadonlyMap<ConversationId, LiveRun>): ReadonlyMap<ConversationId, LiveRun> => {
      const next: Map<ConversationId, LiveRun> = new Map<ConversationId, LiveRun>(runs);
      if (event.finish === RunFinishReason.Completed) {
        next.delete(event.conversationId);
      } else {
        next.set(event.conversationId, { items: [], running: false, error, finish: event.finish });
      }
      return next;
    });
    await this.refreshList();
  }

  // Starts a run, saying so plainly when the engine refuses.
  private async starting(
    start: () => Promise<void>,
    fallback: string = 'The agent could not start. Check its connection in Assistant settings.',
  ): Promise<void> {
    this.sending.set(true);
    try {
      await start();
      await this.refreshList();
    } catch {
      this.failure.set(fallback);
    } finally {
      this.sending.set(false);
    }
  }

  private keepTrackOf(id: ConversationId): void {
    if (this.isPrivate) {
      this.privateIds.add(id);
    }
  }

  // Each goes from the main process's memory, a run still answering is stopped with it.
  private discardPrivate(): void {
    for (const id of this.privateIds) {
      void this.discard(id);
    }
    this.privateIds.clear();
  }

  private async discard(id: ConversationId): Promise<void> {
    try {
      await this.bridge.ai.deleteConversation({ conversationId: id });
    } catch {
      // The window is going; a conversation left behind goes when Orbit quits.
    }
  }

  private async refreshList(): Promise<void> {
    this.list.set(await this.bridge.ai.listConversations({ agent: this.part() }));
  }
}
