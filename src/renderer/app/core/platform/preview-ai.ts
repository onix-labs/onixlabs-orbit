import { ActionEffect } from '@shared/actions/action-effect';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActionPolicy } from '@shared/ai/action-policy';
import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';
import { ActivityDecision } from '@shared/ai/activity-decision';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import { ActivityOutcome } from '@shared/ai/activity-outcome';
import type { ActivityQuery } from '@shared/ai/activity-query';
import type { AddConnectionRequest } from '@shared/ai/add-connection-request';
import type { AgentEvent } from '@shared/ai/agent-event';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { AgentEventListener } from '@shared/ai/agent-event-listener';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';
import { AiPreset } from '@shared/ai/ai-preset';
import type { AiPresetInfo } from '@shared/ai/ai-preset-info';
import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ApprovalAnswer } from '@shared/ai/approval-answer';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalId } from '@shared/ai/approval-id';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ApprovalsChangedListener } from '@shared/ai/approvals-changed-listener';
import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetListener } from '@shared/ai/background-budget-listener';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { BackgroundSpend } from '@shared/ai/background-spend';
import { BudgetUnit } from '@shared/ai/budget-unit';
import type { BranchConversationRequest } from '@shared/ai/branch-conversation-request';
import type { ChatMessage } from '@shared/ai/chat-message';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import type { ConnectionRequest } from '@shared/ai/connection-request';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationListRequest } from '@shared/ai/conversation-list-request';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import type { ConversationRequest } from '@shared/ai/conversation-request';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import { defaultBackgroundBudget } from '@shared/ai/default-background-budget';
import type { ExportActivityRequest } from '@shared/ai/export-activity-request';
import { findAiPreset } from '@shared/ai/find-ai-preset';
import { isAiConnectionId } from '@shared/ai/is-ai-connection-id';
import { isApprovalId } from '@shared/ai/is-approval-id';
import { isConversationId } from '@shared/ai/is-conversation-id';
import { isSuggestionId } from '@shared/ai/is-suggestion-id';
import { OllamaInstallation } from '@shared/ai/ollama-installation';
import type { OllamaModelRequest } from '@shared/ai/ollama-model-request';
import type { OllamaProgressListener } from '@shared/ai/ollama-progress-listener';
import type { OllamaStatus } from '@shared/ai/ollama-status';
import { OllamaTask } from '@shared/ai/ollama-task';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { SendMessageRequest } from '@shared/ai/send-message-request';
import type { SendMessageResult } from '@shared/ai/send-message-result';
import type { SetPolicyRequest } from '@shared/ai/set-policy-request';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionId } from '@shared/ai/suggestion-id';
import type { SuggestionListRequest } from '@shared/ai/suggestion-list-request';
import type { SuggestionRequest } from '@shared/ai/suggestion-request';
import { SuggestionStatus } from '@shared/ai/suggestion-status';
import type { SuggestionsChangedListener } from '@shared/ai/suggestions-changed-listener';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import type { UpdateAgentRequest } from '@shared/ai/update-agent-request';
import type { UpdateConnectionRequest } from '@shared/ai/update-connection-request';
import type { UsageQuery } from '@shared/ai/usage-query';
import type { UsageRow } from '@shared/ai/usage-row';
import type { AiApi } from '@shared/ipc/ai-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

interface PreviewAction {
  readonly name: string;
  readonly part: OrbitPartName;
  readonly title: string;
  readonly description: string;
  readonly effect: ActionEffect;
}

interface PreviewConversation {
  summary: ConversationSummary;
  readonly messages: Array<ChatMessage>;
  stopped: boolean;
  /** Started in a private window: left out of the list, as the main process does. */
  readonly isPrivate: boolean;
}

interface PendingApproval {
  readonly request: ApprovalRequest;
  readonly settle: (approved: boolean) => void;
}

const actions: ReadonlyArray<PreviewAction> = [
  {
    name: 'browser.search-web',
    part: OrbitPartName.Browser,
    title: 'Search the web',
    description: 'Opens a tab with search results.',
    effect: ActionEffect.Change,
  },
  {
    name: 'mail.read-message',
    part: OrbitPartName.Mail,
    title: 'Read message',
    description: 'Reads one email.',
    effect: ActionEffect.Read,
  },
  {
    name: 'mail.send-message',
    part: OrbitPartName.Mail,
    title: 'Send message',
    description: 'Sends an email.',
    effect: ActionEffect.Send,
  },
  {
    name: 'calendar.add-event',
    part: OrbitPartName.Calendar,
    title: 'Add event',
    description: 'Adds an event to the calendar.',
    effect: ActionEffect.Change,
  },
  {
    name: 'todos.create-todo',
    part: OrbitPartName.Todos,
    title: 'Create to-do',
    description: 'Adds a to-do.',
    effect: ActionEffect.Change,
  },
];

const agentNames: ReadonlyMap<OrbitPartName, string> = new Map<OrbitPartName, string>([
  [OrbitPartName.Browser, 'Browser agent'],
  [OrbitPartName.Mail, 'Email agent'],
  [OrbitPartName.Calendar, 'Calendar agent'],
  [OrbitPartName.Todos, 'To-dos agent'],
  [OrbitPartName.Notes, 'Notes agent'],
]);

function brand<TId extends string>(value: string, isId: (candidate: unknown) => candidate is TId): TId {
  if (!isId(value)) {
    throw new Error(`${value} is not a valid id.`);
  }
  return value;
}

/**
 * The AI engine in memory, for {@link PreviewOrbitBridge}: a preview connection, every agent
 * switched on, one waiting suggestion, and a scripted agent. Asking it to add a to-do (or remind you
 * of something) makes it ask for approval, so approvals can be tried without a provider; anything
 * else is answered by repeating it.
 */
export class PreviewAi implements AiApi {
  private nextId: number = 1;
  private readonly connections: Array<AiConnection> = [];
  private agents: Array<AgentSummary>;
  private readonly policies: Map<string, ActionPolicy> = new Map<string, ActionPolicy>();
  private readonly conversations: Map<ConversationId, PreviewConversation> = new Map<
    ConversationId,
    PreviewConversation
  >();
  private readonly pending: Map<ApprovalId, PendingApproval> = new Map<ApprovalId, PendingApproval>();
  private suggestions: Array<Suggestion>;
  private readonly activity: Array<ActivityEntry> = [];
  private readonly agentListeners: Set<AgentEventListener> = new Set<AgentEventListener>();
  private readonly approvalListeners: Set<ApprovalsChangedListener> = new Set<ApprovalsChangedListener>();
  private readonly suggestionListeners: Set<SuggestionsChangedListener> = new Set<SuggestionsChangedListener>();
  private readonly ollamaListeners: Set<OllamaProgressListener> = new Set<OllamaProgressListener>();
  private readonly budgetListeners: Set<BackgroundBudgetListener> = new Set<BackgroundBudgetListener>();
  private budget: BackgroundBudget = defaultBackgroundBudget;
  private ollamaModels: Array<string> = [];
  private readonly userPrices: Map<string, SetModelPriceRequest> = new Map<string, SetModelPriceRequest>();
  public exported: number = 0;

  public constructor() {
    const connection: AiConnection = {
      id: brand('conn-preview', isAiConnectionId),
      preset: AiPreset.Ollama,
      kind: AiProviderKind.Ollama,
      label: 'Preview AI',
      baseUrl: 'http://127.0.0.1:11434',
      models: ['preview', 'preview-large'],
      defaultModel: 'preview',
      needsKey: false,
      hasKey: false,
    };
    this.connections.push(connection);
    this.agents = [...agentNames.entries()].map(([part, name]: [OrbitPartName, string]): AgentSummary => ({
      part,
      name,
      job: `The ${name.toLowerCase()} (preview).`,
      enabled: true,
      connectionId: connection.id,
      model: undefined,
      backgroundModel: undefined,
      wakesByItself: part !== OrbitPartName.Browser,
    }));
    this.suggestions = [
      {
        id: brand('sugg-preview', isSuggestionId),
        agent: OrbitPartName.Mail,
        subjectKey: 'invite-preview',
        title: 'Add this to your calendar?',
        body: 'Sam sent a Teams link for a call tomorrow at 10:00.',
        actionName: 'calendar.add-event',
        actionInput: JSON.stringify({ title: 'Call with Sam', start: '2026-11-21T10:00:00Z' }, undefined, 2),
        status: SuggestionStatus.Open,
        outcome: '',
        conversationId: undefined,
        createdAt: '2026-11-20T09:00:00.000Z',
        updatedAt: '2026-11-20T09:00:00.000Z',
      },
    ];
  }

  public async listConnections(): Promise<ReadonlyArray<AiConnection>> {
    return Promise.resolve([...this.connections]);
  }

  public async addConnection(request: AddConnectionRequest): Promise<AiConnection> {
    const preset: AiPresetInfo = findAiPreset(request.preset);
    const connection: AiConnection = {
      id: brand(`conn-preview-${String(this.nextId++)}`, isAiConnectionId),
      preset: request.preset,
      kind: preset.kind,
      label: request.label,
      baseUrl: request.baseUrl,
      models: request.models,
      defaultModel: request.defaultModel,
      needsKey: preset.needsKey,
      hasKey: request.apiKey !== undefined,
    };
    this.connections.push(connection);
    return Promise.resolve(connection);
  }

  public async updateConnection(request: UpdateConnectionRequest): Promise<AiConnection> {
    const index: number = this.connections.findIndex((each: AiConnection): boolean => each.id === request.id);
    const current: AiConnection | undefined = this.connections[index];
    if (current === undefined) {
      throw new Error('That connection no longer exists.');
    }
    const updated: AiConnection = {
      ...current,
      label: request.label,
      baseUrl: request.baseUrl,
      models: request.models,
      defaultModel: request.defaultModel,
      hasKey: current.hasKey || request.apiKey !== undefined,
    };
    this.connections[index] = updated;
    return Promise.resolve(updated);
  }

  public async removeConnection(request: ConnectionRequest): Promise<ReadonlyArray<AiConnection>> {
    const index: number = this.connections.findIndex((each: AiConnection): boolean => each.id === request.id);
    if (index >= 0) {
      this.connections.splice(index, 1);
    }
    this.agents = this.agents.map((agent: AgentSummary): AgentSummary =>
      agent.connectionId === request.id ? { ...agent, enabled: false, connectionId: undefined } : agent,
    );
    return this.listConnections();
  }

  public async testConnection(request: ConnectionRequest): Promise<ConnectionTestResult> {
    const connection: AiConnection | undefined = this.connections.find(
      (each: AiConnection): boolean => each.id === request.id,
    );
    return Promise.resolve(
      connection === undefined
        ? { ok: false, message: 'That connection no longer exists.', models: [] }
        : {
            ok: true,
            message: `${connection.label} works and offers ${String(connection.models.length)} models.`,
            models: connection.models,
          },
    );
  }

  public async getOllamaStatus(): Promise<OllamaStatus> {
    return Promise.resolve({
      running: this.ollamaModels.length > 0,
      version: this.ollamaModels.length > 0 ? '0.32.14' : undefined,
      baseUrl: 'http://127.0.0.1:11434',
      installation: this.ollamaModels.length > 0 ? OllamaInstallation.Managed : OllamaInstallation.Absent,
      canInstall: this.ollamaModels.length === 0,
      models: this.ollamaModels.map((name: string) => ({ name, sizeBytes: 2_000_000_000, modifiedAt: '' })),
    });
  }

  public async installOllama(): Promise<OllamaStatus> {
    this.ollamaModels = ['llama3.2:3b'];
    this.progress(OllamaTask.Install, undefined);
    return this.getOllamaStatus();
  }

  public async pullOllamaModel(request: OllamaModelRequest): Promise<OllamaStatus> {
    if (!this.ollamaModels.includes(request.model)) {
      this.ollamaModels.push(request.model);
    }
    this.progress(OllamaTask.Pull, request.model);
    return this.getOllamaStatus();
  }

  public async deleteOllamaModel(request: OllamaModelRequest): Promise<OllamaStatus> {
    this.ollamaModels = this.ollamaModels.filter((name: string): boolean => name !== request.model);
    return this.getOllamaStatus();
  }

  public onOllamaProgress(listener: OllamaProgressListener): Unsubscribe {
    return this.subscribe(this.ollamaListeners, listener);
  }

  public async listAgents(): Promise<ReadonlyArray<AgentSummary>> {
    return Promise.resolve([...this.agents]);
  }

  public async updateAgent(request: UpdateAgentRequest): Promise<AgentSummary> {
    const current: AgentSummary | undefined = this.agents.find(
      (agent: AgentSummary): boolean => agent.part === request.part,
    );
    if (current === undefined) {
      throw new Error(`${request.part} has no agent.`);
    }
    const updated: AgentSummary = {
      ...current,
      enabled: request.enabled,
      connectionId: request.connectionId,
      model: request.model,
      backgroundModel: request.backgroundModel,
    };
    this.agents = this.agents.map((agent: AgentSummary): AgentSummary =>
      agent.part === request.part ? updated : agent,
    );
    return Promise.resolve(updated);
  }

  public async listPolicies(): Promise<ReadonlyArray<ActionPolicyEntry>> {
    return Promise.resolve(
      actions.map((action: PreviewAction): ActionPolicyEntry => {
        const locked: boolean = alwaysNeedsApproval(action.effect);
        const stored: ActionPolicy | undefined = this.policies.get(action.name);
        const fallback: ActionPolicy = action.effect === ActionEffect.Read ? ActionPolicy.Allow : ActionPolicy.Ask;
        return {
          ...action,
          policy: locked && stored !== ActionPolicy.Deny ? ActionPolicy.Ask : (stored ?? fallback),
          isDefault: stored === undefined,
          isLocked: locked,
        };
      }),
    );
  }

  public async setPolicy(request: SetPolicyRequest): Promise<ReadonlyArray<ActionPolicyEntry>> {
    const action: PreviewAction | undefined = actions.find(
      (each: PreviewAction): boolean => each.name === request.name,
    );
    if (action === undefined) {
      throw new Error(`${request.name} is not an action.`);
    }
    if (request.policy === ActionPolicy.Allow && alwaysNeedsApproval(action.effect)) {
      throw new Error(`${request.name} always needs approval.`);
    }
    if (request.policy === undefined) {
      this.policies.delete(request.name);
    } else {
      this.policies.set(request.name, request.policy);
    }
    return this.listPolicies();
  }

  public async listConversations(request: ConversationListRequest): Promise<ReadonlyArray<ConversationSummary>> {
    return Promise.resolve(
      [...this.conversations.values()]
        .filter((conversation: PreviewConversation): boolean => !conversation.isPrivate)
        .map((conversation: PreviewConversation): ConversationSummary => conversation.summary)
        .filter(
          (summary: ConversationSummary): boolean => request.agent === undefined || summary.agent === request.agent,
        )
        .reverse(),
    );
  }

  public async getConversation(request: ConversationRequest): Promise<Conversation> {
    const conversation: PreviewConversation = this.require(request.conversationId);
    return Promise.resolve({ summary: conversation.summary, messages: [...conversation.messages] });
  }

  public async deleteConversation(request: ConversationRequest): Promise<boolean> {
    return Promise.resolve(this.conversations.delete(request.conversationId));
  }

  public async sendMessage(request: SendMessageRequest): Promise<SendMessageResult> {
    let conversation: PreviewConversation;
    if (request.conversationId === undefined) {
      conversation = {
        summary: {
          id: brand(`conv-preview-${String(this.nextId++)}`, isConversationId),
          agent: request.agent,
          title: request.text.slice(0, 80),
          origin: ConversationOrigin.Chat,
          updatedAt: new Date().toISOString(),
          isShortened: false,
          isRunning: false,
          model: request.model,
        },
        messages: [],
        stopped: false,
        isPrivate: request.isPrivate === true,
      };
      this.conversations.set(conversation.summary.id, conversation);
    } else {
      conversation = this.require(request.conversationId);
      if (request.model !== undefined) {
        conversation.summary = { ...conversation.summary, model: request.model };
      }
    }
    const attached: AttachedItem | undefined = request.attached;
    conversation.messages.push({
      ...this.message(ChatRole.User, request.text, [], []),
      attachment: attached === undefined ? undefined : { kind: attached.kind, title: attached.title, content: '' },
      files: request.files,
    });
    void this.run(conversation, request.text);
    return Promise.resolve({ conversationId: conversation.summary.id });
  }

  public async continueRun(request: ConversationRequest): Promise<boolean> {
    const conversation: PreviewConversation = this.require(request.conversationId);
    const question: ChatMessage | undefined = conversation.messages
      .filter((message: ChatMessage): boolean => message.role === ChatRole.User)
      .at(-1);
    void this.run(conversation, question?.text ?? '');
    return Promise.resolve(true);
  }

  public async branchConversation(request: BranchConversationRequest): Promise<SendMessageResult> {
    const source: PreviewConversation = this.require(request.conversationId);
    const conversation: PreviewConversation = {
      summary: {
        ...source.summary,
        id: brand(`conv-preview-${String(this.nextId++)}`, isConversationId),
        updatedAt: new Date().toISOString(),
        isRunning: false,
      },
      messages: [...source.messages.slice(0, request.messageIndex), this.message(ChatRole.User, request.text, [], [])],
      stopped: false,
      isPrivate: source.isPrivate,
    };
    this.conversations.set(conversation.summary.id, conversation);
    void this.run(conversation, request.text);
    return Promise.resolve({ conversationId: conversation.summary.id });
  }

  public async stopRun(request: ConversationRequest): Promise<boolean> {
    const conversation: PreviewConversation = this.require(request.conversationId);
    conversation.stopped = true;
    for (const pending of this.pending.values()) {
      if (pending.request.conversationId === request.conversationId) {
        pending.settle(false);
      }
    }
    return Promise.resolve(conversation.summary.isRunning);
  }

  public onAgentEvent(listener: AgentEventListener): Unsubscribe {
    return this.subscribe(this.agentListeners, listener);
  }

  public async listApprovals(): Promise<ReadonlyArray<ApprovalRequest>> {
    return Promise.resolve(this.approvals());
  }

  public async answerApproval(answer: ApprovalAnswer): Promise<ReadonlyArray<ApprovalRequest>> {
    this.pending.get(answer.id)?.settle(answer.decision !== ApprovalDecision.Deny);
    return Promise.resolve(this.approvals());
  }

  public onApprovalsChanged(listener: ApprovalsChangedListener): Unsubscribe {
    return this.subscribe(this.approvalListeners, listener);
  }

  public async listSuggestions(request: SuggestionListRequest): Promise<ReadonlyArray<Suggestion>> {
    return Promise.resolve(
      this.suggestions.filter(
        (suggestion: Suggestion): boolean => request.includeClosed || suggestion.status === SuggestionStatus.Open,
      ),
    );
  }

  public async acceptSuggestion(request: SuggestionRequest): Promise<Suggestion> {
    const suggestion: Suggestion = this.updateSuggestion(request.id, SuggestionStatus.Done, 'Done.');
    this.log(
      suggestion.agent,
      suggestion.actionName ?? '',
      suggestion.actionInput ?? '',
      ActivityDecision.ApprovedOnce,
    );
    return Promise.resolve(suggestion);
  }

  public async dismissSuggestion(request: SuggestionRequest): Promise<Suggestion> {
    return Promise.resolve(this.updateSuggestion(request.id, SuggestionStatus.Dismissed, 'Dismissed.'));
  }

  public onSuggestionsChanged(listener: SuggestionsChangedListener): Unsubscribe {
    return this.subscribe(this.suggestionListeners, listener);
  }

  public async listActivity(query: ActivityQuery): Promise<ReadonlyArray<ActivityEntry>> {
    const text: string = query.text.trim().toLowerCase();
    return Promise.resolve(
      this.activity
        .filter(
          (entry: ActivityEntry): boolean =>
            (query.agent === undefined || entry.agent === query.agent) &&
            (query.decision === undefined || entry.decision === query.decision) &&
            (text === '' || `${entry.actionName} ${entry.inputSummary}`.toLowerCase().includes(text)),
        )
        .slice(-query.limit)
        .reverse(),
    );
  }

  public async exportActivity(_request: ExportActivityRequest): Promise<boolean> {
    this.exported++;
    return Promise.resolve(true);
  }

  public async getUsage(_query: UsageQuery): Promise<ReadonlyArray<UsageRow>> {
    return Promise.resolve([
      {
        day: '2026-11-20',
        provider: AiPreset.Anthropic,
        model: 'claude-opus-5-5',
        agent: OrbitPartName.Mail,
        inputTokens: 12_400,
        outputTokens: 1_800,
        cost: 0.0856,
        costIsEstimate: true,
      },
      {
        day: '2026-11-20',
        provider: AiPreset.Ollama,
        model: 'llama3.2:3b',
        agent: OrbitPartName.Browser,
        inputTokens: 3_000,
        outputTokens: 600,
        cost: 0,
        costIsEstimate: false,
      },
    ]);
  }

  public async getBackgroundBudget(): Promise<BackgroundBudgetStatus> {
    return Promise.resolve(this.budgetStatus());
  }

  public async setBackgroundBudget(budget: BackgroundBudget): Promise<BackgroundBudgetStatus> {
    this.budget = budget;
    const status: BackgroundBudgetStatus = this.budgetStatus();
    for (const listener of this.budgetListeners) {
      listener(status);
    }
    return Promise.resolve(status);
  }

  public onBackgroundBudgetChanged(listener: BackgroundBudgetListener): Unsubscribe {
    return this.subscribe(this.budgetListeners, listener);
  }

  public async listModelPrices(): Promise<ReadonlyArray<ModelPriceInfo>> {
    const models: ReadonlyArray<string> = [
      ...new Set<string>([
        ...this.connections.flatMap((connection: AiConnection): ReadonlyArray<string> => connection.models),
        ...this.userPrices.keys(),
      ]),
    ];
    return Promise.resolve(
      models.map((model: string): ModelPriceInfo => {
        const user: SetModelPriceRequest | undefined = this.userPrices.get(model);
        return {
          model,
          inputPerMillion: user?.inputPerMillion,
          outputPerMillion: user?.outputPerMillion,
          source: user === undefined ? ModelPriceSource.Unknown : ModelPriceSource.User,
          checkedOn: undefined,
        };
      }),
    );
  }

  public async setModelPrice(request: SetModelPriceRequest): Promise<ReadonlyArray<ModelPriceInfo>> {
    if (request.inputPerMillion === undefined) {
      this.userPrices.delete(request.model);
    } else {
      this.userPrices.set(request.model, request);
    }
    return this.listModelPrices();
  }

  private budgetStatus(): BackgroundBudgetStatus {
    const today: BackgroundSpend = { tokens: 14_200, cost: 0.0856, costIsEstimate: true };
    const limit: number | undefined = this.budget.daily;
    const spent: number = this.budget.unit === BudgetUnit.Tokens ? today.tokens : today.cost;
    return { budget: this.budget, today, month: today, isPaused: limit !== undefined && spent >= limit };
  }

  private async run(conversation: PreviewConversation, text: string): Promise<void> {
    conversation.stopped = false;
    this.setRunning(conversation, true);
    this.emit(conversation, AgentEventKind.RunStarted, '', undefined, undefined, undefined);
    const todo: RegExpExecArray | null = /(?:to-?do|remind me)(?: to)?\s*(.*)/i.exec(text);
    if (todo === null) {
      const agent: string = agentNames.get(conversation.summary.agent) ?? 'agent';
      await this.say(
        conversation,
        `You asked the ${agent}: “${text}”. This is the preview agent; connect a real AI in Assistant settings.`,
        [],
      );
    } else {
      await this.addTodo(conversation, todo[1]?.trim() === '' ? text : (todo[1] ?? text));
    }
    this.setRunning(conversation, false);
    this.emit(
      conversation,
      AgentEventKind.RunFinished,
      '',
      undefined,
      undefined,
      this.isStopped(conversation) ? RunFinishReason.Stopped : RunFinishReason.Completed,
    );
  }

  private async addTodo(conversation: PreviewConversation, title: string): Promise<void> {
    const call: ChatToolCall = { id: `call-${String(this.nextId++)}`, name: 'todos.create-todo', input: { title } };
    await this.say(conversation, 'I’ll add that to your to-dos.', [call]);
    this.emit(conversation, AgentEventKind.ToolStarted, '', call, undefined, undefined);
    const approved: boolean = await this.ask(conversation, call);
    const result: ChatToolResult = {
      callId: call.id,
      name: call.name,
      status: approved ? ToolCallStatus.Succeeded : ToolCallStatus.Denied,
      content: approved ? '"todo-1"' : 'The user said no.',
      output: approved ? '"todo-1"' : 'The user said no.',
      untrusted: false,
    };
    this.log(
      conversation.summary.agent,
      call.name,
      JSON.stringify(call.input),
      approved ? ActivityDecision.ApprovedOnce : ActivityDecision.Denied,
    );
    conversation.messages.push(this.message(ChatRole.Tool, '', [], [result]));
    this.emit(conversation, AgentEventKind.ToolFinished, '', call, result, undefined);
    if (!conversation.stopped) {
      await this.say(conversation, approved ? 'Added it to your to-dos.' : 'OK, I haven’t added it.', []);
    }
  }

  private async ask(conversation: PreviewConversation, call: ChatToolCall): Promise<boolean> {
    const id: ApprovalId = brand(`appr-preview-${String(this.nextId++)}`, isApprovalId);
    const now: Date = new Date();
    const request: ApprovalRequest = {
      id,
      agent: conversation.summary.agent,
      conversationId: conversation.summary.id,
      actionName: call.name,
      actionTitle: 'Create to-do',
      effect: ActionEffect.Change,
      input: JSON.stringify(call.input, undefined, 2),
      reasons: ['Your rules say to ask before this action.'],
      agentNote: 'I’ll add that to your to-dos.',
      followsUntrusted: false,
      canApproveForConversation: true,
      requestedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 5 * 60_000).toISOString(),
    };
    return new Promise<boolean>((resolve: (approved: boolean) => void): void => {
      this.pending.set(id, {
        request,
        settle: (approved: boolean): void => {
          this.pending.delete(id);
          resolve(approved);
          this.approvalsChanged();
        },
      });
      this.approvalsChanged();
    });
  }

  private async say(
    conversation: PreviewConversation,
    text: string,
    toolCalls: ReadonlyArray<ChatToolCall>,
  ): Promise<void> {
    const words: ReadonlyArray<string> = text.split(' ');
    for (const [index, word] of words.entries()) {
      if (conversation.stopped) {
        break;
      }
      await Promise.resolve();
      this.emit(conversation, AgentEventKind.Text, index === 0 ? word : ` ${word}`, undefined, undefined, undefined);
    }
    conversation.messages.push(this.message(ChatRole.Assistant, text, toolCalls, []));
  }

  // Read through a method: a stop can arrive during any await, which narrowing cannot see.
  private isStopped(conversation: PreviewConversation): boolean {
    return conversation.stopped;
  }

  private message(
    role: ChatRole,
    text: string,
    toolCalls: ReadonlyArray<ChatToolCall>,
    toolResults: ReadonlyArray<ChatToolResult>,
  ): ChatMessage {
    return { role, text, toolCalls, toolResults, replay: undefined, at: new Date().toISOString() };
  }

  private log(agent: OrbitPartName, actionName: string, inputSummary: string, decision: ActivityDecision): void {
    this.activity.push({
      id: this.activity.length + 1,
      at: new Date().toISOString(),
      agent,
      conversationId: undefined,
      actionName,
      inputSummary,
      decision,
      outcome: decision === ActivityDecision.Denied ? ActivityOutcome.NotRun : ActivityOutcome.Succeeded,
      detail: '',
    });
  }

  private updateSuggestion(id: SuggestionId, status: SuggestionStatus, outcome: string): Suggestion {
    const current: Suggestion | undefined = this.suggestions.find((each: Suggestion): boolean => each.id === id);
    if (current === undefined) {
      throw new Error('That suggestion no longer exists.');
    }
    const updated: Suggestion = { ...current, status, outcome };
    this.suggestions = this.suggestions.map((each: Suggestion): Suggestion => (each.id === id ? updated : each));
    const open: ReadonlyArray<Suggestion> = this.suggestions.filter(
      (each: Suggestion): boolean => each.status === SuggestionStatus.Open,
    );
    for (const listener of this.suggestionListeners) {
      listener(open);
    }
    return updated;
  }

  private progress(task: OllamaTask, model: string | undefined): void {
    for (const listener of this.ollamaListeners) {
      listener({ task, model, status: 'Done', completed: 0, total: 0, done: true, error: undefined });
    }
  }

  private setRunning(conversation: PreviewConversation, isRunning: boolean): void {
    conversation.summary = { ...conversation.summary, isRunning, updatedAt: new Date().toISOString() };
  }

  private emit(
    conversation: PreviewConversation,
    kind: AgentEventKind,
    text: string,
    toolCall: ChatToolCall | undefined,
    toolResult: ChatToolResult | undefined,
    finish: RunFinishReason | undefined,
  ): void {
    const event: AgentEvent = { conversationId: conversation.summary.id, kind, text, toolCall, toolResult, finish };
    for (const listener of this.agentListeners) {
      listener(event);
    }
  }

  private approvals(): ReadonlyArray<ApprovalRequest> {
    return [...this.pending.values()].map((pending: PendingApproval): ApprovalRequest => pending.request);
  }

  private approvalsChanged(): void {
    const approvals: ReadonlyArray<ApprovalRequest> = this.approvals();
    for (const listener of this.approvalListeners) {
      listener(approvals);
    }
  }

  private require(id: ConversationId): PreviewConversation {
    const conversation: PreviewConversation | undefined = this.conversations.get(id);
    if (conversation === undefined) {
      throw new Error('That conversation no longer exists.');
    }
    return conversation;
  }

  private subscribe<TListener>(listeners: Set<TListener>, listener: TListener): Unsubscribe {
    listeners.add(listener);
    return (): void => {
      listeners.delete(listener);
    };
  }
}
