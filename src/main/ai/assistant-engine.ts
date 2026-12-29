import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActivityDecision } from '@shared/ai/activity-decision';
import { ActivityOutcome } from '@shared/ai/activity-outcome';
import type { BranchConversationRequest } from '@shared/ai/branch-conversation-request';
import type { ChatFile } from '@shared/ai/chat-file';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationId } from '@shared/ai/conversation-id';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import type { SendMessageRequest } from '@shared/ai/send-message-request';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionId } from '@shared/ai/suggestion-id';
import { SuggestionStatus } from '@shared/ai/suggestion-status';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { redactSecrets } from '@shared/redaction/redact-secrets';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { ActionRegistry } from '../actions/action-registry';
import type { RegisteredAction } from '../actions/registered-action';
import type { AppLogger } from '../logging/app-logger';
import type { ActivityLog } from './activity/activity-log';
import type { AgentDirectory } from './agents/agent-directory';
import type { AgentLoop } from './agents/agent-loop';
import { AgentRunMode } from './agents/agent-run-mode';
import { composeWakeMessage } from './agents/compose-wake-message';
import type { ResolvedAgent } from './agents/resolved-agent';
import { WakeTarget } from './agents/wake-target';
import { AiSetupError } from './ai-setup-error';
import type { AttachmentReader } from './attachments/attachment-reader';
import type { AttachmentReading } from './attachments/attachment-reading';
import { keepFiles } from './attachments/keep-files';
import type { AiNotifier } from './ai-notifier';
import type { ApprovalGate } from './approvals/approval-gate';
import type { Authorisation } from './approvals/authorisation';
import type { ConversationStore } from './conversations/conversation-store';
import type { StoredConversation } from './conversations/stored-conversation';
import { toTitle } from './conversations/to-title';
import type { IdSource } from './ids/id-source';
import type { SuggestionStore } from './suggestions/suggestion-store';
import type { Clock } from './time/clock';
import type { BackgroundAllowance } from './usage/background-allowance';

const inputSchema: ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

/**
 * Runs agents: when the user asks one something, when one is woken, and when the user accepts a
 * suggestion. Runs go on in the background and stream their progress; this keeps track of them so
 * they can be stopped.
 */
export class AssistantEngine extends WakeTarget {
  private readonly running: Map<ConversationId, AbortController> = new Map<ConversationId, AbortController>();
  private readonly suggestionRuns: AbortController = new AbortController();

  public constructor(
    private readonly agents: AgentDirectory,
    private readonly loop: AgentLoop,
    private readonly conversations: ConversationStore,
    private readonly suggestions: SuggestionStore,
    private readonly registry: ActionRegistry,
    private readonly gate: ApprovalGate,
    private readonly activity: ActivityLog,
    private readonly notifier: AiNotifier,
    private readonly ids: IdSource,
    private readonly clock: Clock,
    private readonly logger: AppLogger,
    private readonly attachments: AttachmentReader,
    private readonly allowance: BackgroundAllowance,
  ) {
    super();
  }

  public async send(request: SendMessageRequest): Promise<ConversationId> {
    const existing: StoredConversation | undefined =
      request.conversationId === undefined ? undefined : await this.conversations.get(request.conversationId);
    const agent: ResolvedAgent = await this.agents.resolve(
      request.agent,
      AgentRunMode.Chat,
      request.model ?? existing?.model,
    );
    // Read before anything is saved, so an item that cannot be read leaves no half-asked question.
    const reading: AttachmentReading | undefined =
      request.attached === undefined
        ? undefined
        : await this.attachments.read(request.attached, request.isPrivate === true);
    const files: ReadonlyArray<ChatFile> = keepFiles(request.files ?? [], agent.preset, (): string => this.ids.nonce());
    // A file from disk, like an attached email or page, may be someone else's words.
    const isUntrusted: boolean = (reading?.isUntrusted ?? false) || files.length > 0;
    let id: ConversationId;
    if (request.conversationId === undefined) {
      id = this.ids.conversation();
      await this.conversations.create({
        id,
        agent: request.agent,
        title: toTitle(request.text),
        origin: ConversationOrigin.Chat,
        // An attached email or page is someone else's text, so the gate treats it as untrusted
        // from the first word, as it does a wake message.
        hasUntrusted: isUntrusted,
        isShortened: false,
        updatedAt: '',
        model: request.model,
        // Asked from a private window: kept in memory only, never saved to the history.
        isPrivate: request.isPrivate === true,
      });
    } else {
      id = request.conversationId;
      if (existing?.agent !== request.agent) {
        throw new AiSetupError('That conversation no longer exists.');
      }
      if (this.running.has(id)) {
        throw new AiSetupError('The agent is still answering. Wait for it, or stop it.');
      }
      if (isUntrusted) {
        await this.conversations.markUntrusted(id);
      }
      if (request.model !== undefined && request.model !== existing.model) {
        await this.conversations.setModel(id, request.model);
      }
    }
    await this.conversations.append(id, {
      role: ChatRole.User,
      text: request.text,
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: this.clock.now().toISOString(),
      attachment: reading?.attachment,
      files: files.length === 0 ? undefined : files,
    });
    void this.start(id, agent, AgentRunMode.Chat, []);
    return id;
  }

  /**
   * Lets the agent go on in a conversation it left unfinished: it reached its step limit, was
   * stopped, or failed. Nothing is added; the agent picks up from the conversation as it stands.
   * @param conversationId The conversation.
   */
  public async resume(conversationId: ConversationId): Promise<void> {
    const existing: StoredConversation | undefined = await this.conversations.get(conversationId);
    if (existing === undefined) {
      throw new AiSetupError('That conversation no longer exists.');
    }
    if (this.running.has(conversationId)) {
      throw new AiSetupError('The agent is still answering. Wait for it, or stop it.');
    }
    const agent: ResolvedAgent = await this.agents.resolve(existing.agent, AgentRunMode.Chat, existing.model);
    void this.start(conversationId, agent, AgentRunMode.Chat, []);
  }

  /**
   * Asks again from one of the user's earlier questions, perhaps reworded, in a new conversation
   * that starts with everything before it. Messages are never changed once written, so the
   * original conversation stays as it was.
   * @param request The conversation, the question and its new words.
   * @returns Returns the new conversation.
   */
  public async branch(request: BranchConversationRequest): Promise<ConversationId> {
    const source: StoredConversation | undefined = await this.conversations.get(request.conversationId);
    if (source === undefined) {
      throw new AiSetupError('That conversation no longer exists.');
    }
    const messages: ReadonlyArray<ChatMessage> = await this.conversations.messages(source.id);
    if (messages[request.messageIndex]?.role !== ChatRole.User) {
      throw new AiSetupError('That question is no longer in the conversation.');
    }
    const model: string | undefined = request.model ?? source.model;
    const agent: ResolvedAgent = await this.agents.resolve(source.agent, AgentRunMode.Chat, model);
    const earlier: ReadonlyArray<ChatMessage> = messages.slice(0, request.messageIndex);
    const id: ConversationId = this.ids.conversation();
    await this.conversations.create({
      id,
      agent: source.agent,
      title: earlier.some((message: ChatMessage): boolean => message.role === ChatRole.User)
        ? source.title
        : toTitle(request.text),
      origin: ConversationOrigin.Chat,
      // What came before is carried over, untrusted content and attachments included, so the gate
      // stays as strict.
      hasUntrusted: source.hasUntrusted,
      isShortened: false,
      updatedAt: '',
      model,
      // A private conversation's branch stays private.
      isPrivate: source.isPrivate === true,
    });
    for (const message of earlier) {
      await this.conversations.append(id, message);
    }
    await this.conversations.append(id, {
      role: ChatRole.User,
      text: request.text,
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: this.clock.now().toISOString(),
      // The question keeps what was attached to it, as it was read then.
      attachment: messages[request.messageIndex]?.attachment,
      files: messages[request.messageIndex]?.files,
    });
    void this.start(id, agent, AgentRunMode.Chat, []);
    return id;
  }

  public stop(conversationId: ConversationId): boolean {
    const controller: AbortController | undefined = this.running.get(conversationId);
    controller?.abort();
    return controller !== undefined;
  }

  public stopAll(): void {
    for (const controller of this.running.values()) {
      controller.abort();
    }
    this.suggestionRuns.abort();
  }

  public async list(agent: OrbitPartName | undefined): Promise<ReadonlyArray<ConversationSummary>> {
    const stored: ReadonlyArray<StoredConversation> = await this.conversations.list(agent);
    return stored.map((conversation: StoredConversation): ConversationSummary => this.summary(conversation));
  }

  public async get(id: ConversationId): Promise<Conversation> {
    const stored: StoredConversation | undefined = await this.conversations.get(id);
    if (stored === undefined) {
      throw new AiSetupError('That conversation no longer exists.');
    }
    return { summary: this.summary(stored), messages: await this.conversations.messages(id) };
  }

  public async delete(id: ConversationId): Promise<boolean> {
    // A private conversation goes when its window or panel closes, even mid-answer: the run is
    // stopped, and what it still writes goes nowhere.
    if (this.conversations.isPrivate(id)) {
      this.stop(id);
    } else if (this.running.has(id)) {
      return false;
    }
    await this.conversations.delete(id);
    this.gate.forget(id);
    return true;
  }

  /**
   * Whether an agent may wake: it is switched on, and the background budget is not used up. While
   * the budget is used up, events are passed over rather than saved for later, so a new day does not
   * start with a flood of catch-up work.
   * @param part The agent's part.
   * @returns Returns whether it may wake.
   */
  public async canWake(part: OrbitPartName): Promise<boolean> {
    return (await this.agents.isEnabled(part)) && !(await this.allowance.isPaused());
  }

  public async isKnown(subjectKey: string): Promise<boolean> {
    return this.suggestions.hasSubject(subjectKey);
  }

  public async wake(part: OrbitPartName, events: ReadonlyArray<OrbitEvent>): Promise<void> {
    const agent: ResolvedAgent = await this.agents.resolve(part, AgentRunMode.Wake);
    const id: ConversationId = this.ids.conversation();
    await this.conversations.create({
      id,
      agent: part,
      title: `${agent.definition.wakeTitle} (${String(events.length)})`,
      origin: ConversationOrigin.Wake,
      // The events carry text from emails and invitations, so the gate treats it as untrusted from
      // the first word.
      hasUntrusted: true,
      isShortened: false,
      updatedAt: '',
    });
    await this.conversations.append(id, {
      role: ChatRole.User,
      text: composeWakeMessage(agent.definition, events, (): string => this.ids.nonce()),
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: this.clock.now().toISOString(),
    });
    await this.start(
      id,
      agent,
      AgentRunMode.Wake,
      events.map((event: OrbitEvent): string => event.subjectKey),
    );
  }

  public async listSuggestions(includeClosed: boolean): Promise<ReadonlyArray<Suggestion>> {
    return this.suggestions.list(includeClosed);
  }

  /**
   * Accepts a suggestion. Its action then goes through the approval gate as if it followed untrusted
   * content, because the agent wrote its input after reading an email or an invitation: only reads
   * run without the user saying yes to the exact input.
   * @param id The suggestion.
   * @returns Returns the suggestion as it now stands.
   */
  public async accept(id: SuggestionId): Promise<Suggestion> {
    const suggestion: Suggestion = await this.requireSuggestion(id);
    if (suggestion.status !== SuggestionStatus.Open) {
      return suggestion;
    }
    if (suggestion.actionName === undefined) {
      return this.settle(id, SuggestionStatus.Done, 'Noted.');
    }
    const action: RegisteredAction | undefined = this.registry.get(suggestion.actionName);
    if (action === undefined) {
      return this.settle(id, SuggestionStatus.Failed, `${suggestion.actionName} is not available.`);
    }
    const running: Suggestion = await this.settle(id, SuggestionStatus.Running, 'Waiting for your approval.');
    void this.runSuggestion(suggestion, action);
    return running;
  }

  public async dismiss(id: SuggestionId): Promise<Suggestion> {
    const suggestion: Suggestion = await this.requireSuggestion(id);
    if (suggestion.status !== SuggestionStatus.Open) {
      return suggestion;
    }
    return this.settle(id, SuggestionStatus.Dismissed, 'Dismissed.');
  }

  private async start(
    id: ConversationId,
    agent: ResolvedAgent,
    mode: AgentRunMode,
    subjectKeys: ReadonlyArray<string>,
  ): Promise<void> {
    const controller: AbortController = new AbortController();
    this.running.set(id, controller);
    try {
      await this.loop.run({
        conversationId: id,
        agent: agent.definition,
        mode,
        provider: agent.provider,
        preset: agent.preset,
        model: agent.model,
        limits: agent.limits,
        subjectKeys,
        signal: controller.signal,
      });
    } catch (error: unknown) {
      this.logger.error('ai', 'An agent run failed unexpectedly.', error);
    } finally {
      this.running.delete(id);
    }
  }

  private async runSuggestion(suggestion: Suggestion, action: RegisteredAction): Promise<void> {
    const input: Readonly<Record<string, unknown>> = this.inputOf(suggestion.actionInput);
    try {
      const authorisation: Authorisation = await this.gate.authorise(
        {
          agent: suggestion.agent,
          conversationId: suggestion.conversationId,
          action: action.summary,
          input,
          followsUntrusted: true,
          agentNote: `${suggestion.title} ${suggestion.body}`,
        },
        this.suggestionRuns.signal,
      );
      if (!authorisation.allowed) {
        await this.record(suggestion, input, authorisation.decision, ActivityOutcome.NotRun, '');
        // Not answering in time leaves it open for later; saying no closes it.
        await this.settle(
          suggestion.id,
          authorisation.decision === ActivityDecision.TimedOut ? SuggestionStatus.Open : SuggestionStatus.Failed,
          authorisation.decision === ActivityDecision.TimedOut ? '' : 'Not run.',
        );
        return;
      }
      await action.invoke(input);
      await this.record(suggestion, input, authorisation.decision, ActivityOutcome.Succeeded, '');
      await this.settle(suggestion.id, SuggestionStatus.Done, 'Done.');
    } catch (error: unknown) {
      const message: string = redactSecrets(error instanceof Error ? error.message : 'It failed.').slice(0, 300);
      await this.record(suggestion, input, ActivityDecision.ApprovedOnce, ActivityOutcome.Failed, message);
      await this.settle(suggestion.id, SuggestionStatus.Failed, message);
    }
  }

  private inputOf(json: string | undefined): Readonly<Record<string, unknown>> {
    try {
      const parsed: ZodSafeParseResult<Readonly<Record<string, unknown>>> = inputSchema.safeParse(
        JSON.parse(json ?? '{}'),
      );
      return parsed.success ? parsed.data : {};
    } catch {
      return {};
    }
  }

  private async record(
    suggestion: Suggestion,
    input: Readonly<Record<string, unknown>>,
    decision: ActivityDecision,
    outcome: ActivityOutcome,
    detail: string,
  ): Promise<void> {
    await this.activity.append({
      agent: suggestion.agent,
      conversationId: suggestion.conversationId,
      actionName: suggestion.actionName ?? '',
      input,
      decision,
      outcome,
      detail: detail === '' ? `From the suggestion “${suggestion.title}”.` : detail,
    });
  }

  private async settle(id: SuggestionId, status: SuggestionStatus, outcome: string): Promise<Suggestion> {
    const updated: Suggestion | undefined = await this.suggestions.update(id, status, outcome);
    this.notifier.suggestionsChanged(await this.suggestions.list(false));
    if (updated === undefined) {
      throw new AiSetupError('That suggestion no longer exists.');
    }
    return updated;
  }

  private async requireSuggestion(id: SuggestionId): Promise<Suggestion> {
    const suggestion: Suggestion | undefined = await this.suggestions.get(id);
    if (suggestion === undefined) {
      throw new AiSetupError('That suggestion no longer exists.');
    }
    return suggestion;
  }

  private summary(conversation: StoredConversation): ConversationSummary {
    return {
      id: conversation.id,
      agent: conversation.agent,
      title: conversation.title,
      origin: conversation.origin,
      updatedAt: conversation.updatedAt,
      isShortened: conversation.isShortened,
      isRunning: this.running.has(conversation.id),
      model: conversation.model,
    };
  }
}
