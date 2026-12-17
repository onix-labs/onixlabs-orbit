import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { ActivityDecision } from '@shared/ai/activity-decision';
import { ActivityOutcome } from '@shared/ai/activity-outcome';
import { AgentEventKind } from '@shared/ai/agent-event-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import type { ChatReplay } from '@shared/ai/chat-replay';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import { readsImages } from '@shared/ai/reads-images';
import { RunFinishReason } from '@shared/ai/run-finish-reason';
import type { Suggestion } from '@shared/ai/suggestion';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { redactSecrets } from '@shared/redaction/redact-secrets';
import type { ZodSafeParseResult } from 'zod';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import type { AppLogger } from '../../logging/app-logger';
import type { ActivityLog } from '../activity/activity-log';
import type { AiNotifier } from '../ai-notifier';
import type { ApprovalGate } from '../approvals/approval-gate';
import type { Authorisation } from '../approvals/authorisation';
import type { ContextLimits } from '../context/context-limits';
import type { ShortenedConversation } from '../context/shortened-conversation';
import { shortenConversation } from '../context/shorten-conversation';
import type { ConversationStore } from '../conversations/conversation-store';
import type { StoredConversation } from '../conversations/stored-conversation';
import type { IdSource } from '../ids/id-source';
import { fromWireToolName } from '../providers/from-wire-tool-name';
import { ModelFinishReason } from '../providers/model-finish-reason';
import type { ModelRequest } from '../providers/model-request';
import { ModelStreamEventKind } from '../providers/model-stream-event-kind';
import type { ModelTool } from '../providers/model-tool';
import type { ModelUsage } from '../providers/model-usage';
import { toWireToolName } from '../providers/to-wire-tool-name';
import type { SuggestionStore } from '../suggestions/suggestion-store';
import type { Clock } from '../time/clock';
import type { BackgroundAllowance } from '../usage/background-allowance';
import type { UsageStore } from '../usage/usage-store';
import { isUntrustedSource } from '../untrusted/is-untrusted-source';
import { wrapUntrusted } from '../untrusted/wrap-untrusted';
import type { AgentRun } from './agent-run';
import { AgentRunMode } from './agent-run-mode';
import { composeSystemPrompt } from './compose-system-prompt';
import { describeRunFailure } from './describe-run-failure';
import { suggestTool } from './suggest-tool';
import { toModelMessages } from './to-model-messages';
import type { SuggestionInput } from './suggestion-input';
import { suggestionInputSchema } from './suggestion-input-schema';

interface ModelAnswer {
  readonly text: string;
  readonly calls: ReadonlyArray<ChatToolCall>;
  readonly replay: ChatReplay | undefined;
  readonly finish: ModelFinishReason;
}

const suggestName: string = fromWireToolName(suggestTool.name);
const resultLimit: number = 30000;
const outputLimit: number = 4000;
const declinedNotes: ReadonlyMap<ActivityDecision, string> = new Map<ActivityDecision, string>([
  [ActivityDecision.Denied, 'The user said no, so it was not run. Do not try it again unless the user asks.'],
  [ActivityDecision.TimedOut, 'The user did not answer in time, so it was not run.'],
  [ActivityDecision.Blocked, 'The user’s rules never allow this action, so it was not run.'],
  [ActivityDecision.Stopped, 'The user stopped the agent, so it was not run.'],
]);
const declinedStatuses: ReadonlyMap<ActivityDecision, ToolCallStatus> = new Map<ActivityDecision, ToolCallStatus>([
  [ActivityDecision.Denied, ToolCallStatus.Denied],
  [ActivityDecision.TimedOut, ToolCallStatus.TimedOut],
  [ActivityDecision.Blocked, ToolCallStatus.Blocked],
  [ActivityDecision.Stopped, ToolCallStatus.Stopped],
]);

/**
 * Runs an agent: calls the model with every part's actions as tools, runs the calls it makes
 * through the approval gate, feeds the results back, and repeats until the model answers without a
 * tool call, the step cap is reached, the user stops it, or (for a woken agent) the background
 * budget is used up. Everything streams to windows as it
 * happens, and every call is written to the activity log.
 */
export class AgentLoop {
  public constructor(
    private readonly registry: ActionRegistry,
    private readonly conversations: ConversationStore,
    private readonly gate: ApprovalGate,
    private readonly activity: ActivityLog,
    private readonly usage: UsageStore,
    private readonly suggestions: SuggestionStore,
    private readonly notifier: AiNotifier,
    private readonly clock: Clock,
    private readonly ids: IdSource,
    private readonly logger: AppLogger,
    private readonly limits: ContextLimits,
    private readonly allowance: BackgroundAllowance,
    private readonly maxSteps: number = 8,
  ) {}

  public async run(run: AgentRun): Promise<RunFinishReason> {
    this.emit(run, AgentEventKind.RunStarted, '', undefined, undefined, undefined);
    let reason: RunFinishReason;
    let message: string = '';
    try {
      reason = await this.loop(run);
    } catch (error: unknown) {
      if (run.signal.aborted) {
        reason = RunFinishReason.Stopped;
      } else {
        reason = RunFinishReason.Failed;
        message = describeRunFailure(error);
        this.logger.warn('ai', `The ${run.agent.part} agent failed.`, error);
      }
    }
    this.emit(run, AgentEventKind.RunFinished, message, undefined, undefined, reason);
    return reason;
  }

  private async loop(run: AgentRun): Promise<RunFinishReason> {
    const tools: ReadonlyArray<ModelTool> = this.tools(run.mode);
    const system: string = composeSystemPrompt(
      run.agent,
      run.mode,
      this.registry.get('browser.search-web') !== undefined,
    );
    const limit: number = this.limits.forMessages(run.model, system, JSON.stringify(tools), run.limits);
    let isMarkedShortened: boolean = false;
    await this.closeUnansweredCalls(run);
    for (let step: number = 0; step < this.maxSteps; step++) {
      if (run.signal.aborted) {
        return RunFinishReason.Stopped;
      }
      // Checked before every call, so a woken agent overshoots the budget by one call at most.
      if (run.mode === AgentRunMode.Wake && (await this.allowance.isPaused())) {
        return RunFinishReason.BudgetReached;
      }
      // An answer cut short is kept for the user but not sent back: the model starts again. What is
      // sent (with its [Sent …] lines and attachments) is then shortened to fit the model.
      const sent: ShortenedConversation = shortenConversation(
        toModelMessages(
          (await this.conversations.messages(run.conversationId)).filter(
            (message: ChatMessage): boolean => message.incomplete !== true,
          ),
          this.clock.timeZone(),
          readsImages(run.preset),
        ),
        limit,
      );
      if (sent.isShortened && !isMarkedShortened) {
        await this.conversations.markShortened(run.conversationId);
        isMarkedShortened = true;
      }
      const answer: ModelAnswer = await this.ask(run, {
        model: run.model,
        system,
        messages: sent.messages,
        tools,
        maxOutputTokens: run.limits?.maxOutputTokens,
      });
      await this.append(run, ChatRole.Assistant, answer.text, answer.calls, [], answer.replay);
      if (answer.calls.length === 0) {
        return RunFinishReason.Completed;
      }
      const results: Array<ChatToolResult> = [];
      for (const call of answer.calls) {
        results.push(this.isStopped(run) ? this.stoppedResult(call) : await this.runTool(run, call, answer.text));
      }
      // Every tool call is answered, even when stopped, or the next request would be refused.
      await this.append(run, ChatRole.Tool, '', [], results, undefined);
    }
    return this.isStopped(run) ? RunFinishReason.Stopped : RunFinishReason.StepLimit;
  }

  private async ask(run: AgentRun, request: ModelRequest): Promise<ModelAnswer> {
    let text: string = '';
    const calls: Array<ChatToolCall> = [];
    let replay: ChatReplay | undefined = undefined;
    let finish: ModelFinishReason = ModelFinishReason.Other;
    let usage: ModelUsage | undefined = undefined;
    try {
      for await (const event of run.provider.stream(request, run.signal)) {
        switch (event.kind) {
          case ModelStreamEventKind.Text:
            text += event.text;
            this.emit(run, AgentEventKind.Text, event.text, undefined, undefined, undefined);
            break;
          case ModelStreamEventKind.ToolCall:
            calls.push(event.call);
            break;
          case ModelStreamEventKind.Usage:
            usage = event.usage;
            break;
          case ModelStreamEventKind.Replay:
            replay = event.replay;
            break;
          case ModelStreamEventKind.Finish:
            finish = event.reason;
            break;
        }
      }
    } catch (error: unknown) {
      // What had arrived stays in the conversation, marked as cut short, so a failure or a stop
      // never throws away the start of an answer.
      if (text !== '') {
        await this.append(run, ChatRole.Assistant, text, [], [], undefined, true);
      }
      throw error;
    }
    if (run.signal.aborted && calls.length === 0 && finish === ModelFinishReason.Other) {
      // A provider that ends its stream quietly when stopped, rather than throwing.
      if (text !== '') {
        await this.append(run, ChatRole.Assistant, text, [], [], undefined, true);
      }
      throw new DOMException('The run was stopped.', 'AbortError');
    }
    if (usage !== undefined) {
      await this.recordUsage(run, usage);
    }
    if (finish === ModelFinishReason.Refusal && text === '' && calls.length === 0) {
      text = 'The model declined to answer this.';
      this.emit(run, AgentEventKind.Text, text, undefined, undefined, undefined);
    }
    return { text, calls, replay, finish };
  }

  private async runTool(run: AgentRun, call: ChatToolCall, note: string): Promise<ChatToolResult> {
    this.emit(run, AgentEventKind.ToolStarted, '', call, undefined, undefined);
    const conversation: StoredConversation | undefined = await this.conversations.get(run.conversationId);
    // Unknown counts as untrusted: the gate must never relax because a row could not be read.
    const followsUntrusted: boolean = conversation?.hasUntrusted ?? true;
    const result: ChatToolResult =
      call.name === suggestName
        ? await this.suggest(run, call)
        : await this.runAction(run, call, followsUntrusted, note);
    if (result.untrusted) {
      await this.conversations.markUntrusted(run.conversationId);
    }
    this.emit(run, AgentEventKind.ToolFinished, '', call, result, undefined);
    return result;
  }

  private async runAction(
    run: AgentRun,
    call: ChatToolCall,
    followsUntrusted: boolean,
    note: string,
  ): Promise<ChatToolResult> {
    const action: RegisteredAction | undefined = this.registry.get(call.name);
    const summary: ActionSummary | undefined = action?.summary;
    if (
      action === undefined ||
      summary === undefined ||
      (run.mode === AgentRunMode.Wake && summary.effect !== ActionEffect.Read)
    ) {
      await this.log(
        run,
        call,
        ActivityDecision.Refused,
        ActivityOutcome.NotRun,
        'Not an action this agent may use here.',
      );
      return this.result(
        call,
        ToolCallStatus.Failed,
        `There is no action called ${call.name} that you may use here.`,
        false,
      );
    }
    const authorisation: Authorisation = await this.gate.authorise(
      {
        agent: run.agent.part,
        conversationId: run.conversationId,
        action: summary,
        input: call.input,
        followsUntrusted,
        agentNote: note,
      },
      run.signal,
    );
    if (!authorisation.allowed) {
      const why: string = declinedNotes.get(authorisation.decision) ?? 'It was not run.';
      await this.log(run, call, authorisation.decision, ActivityOutcome.NotRun, why);
      return this.result(call, declinedStatuses.get(authorisation.decision) ?? ToolCallStatus.Denied, why, false);
    }
    try {
      const output: unknown = await action.invoke(call.input);
      const text: string = this.stringify(output);
      const untrusted: boolean = isUntrustedSource(summary);
      await this.log(run, call, authorisation.decision, ActivityOutcome.Succeeded, '');
      return {
        callId: call.id,
        name: call.name,
        status: ToolCallStatus.Succeeded,
        content: untrusted ? wrapUntrusted(call.name, text, this.ids.nonce()) : text,
        output: text.slice(0, outputLimit),
        untrusted,
      };
    } catch (error: unknown) {
      const message: string = redactSecrets(error instanceof Error ? error.message : 'The action failed.').slice(
        0,
        500,
      );
      await this.log(run, call, authorisation.decision, ActivityOutcome.Failed, message);
      return this.result(call, ToolCallStatus.Failed, `The action failed: ${message}`, false);
    }
  }

  private async suggest(run: AgentRun, call: ChatToolCall): Promise<ChatToolResult> {
    if (run.mode !== AgentRunMode.Wake) {
      return this.result(
        call,
        ToolCallStatus.Failed,
        'Suggestions are only for background work; ask the user instead.',
        false,
      );
    }
    const parsed: ZodSafeParseResult<SuggestionInput> = suggestionInputSchema.safeParse(call.input);
    if (!parsed.success) {
      return this.result(call, ToolCallStatus.Failed, 'The suggestion needs a subject key, a title and a body.', false);
    }
    const input: SuggestionInput = parsed.data;
    if (!run.subjectKeys.includes(input.subjectKey)) {
      return this.result(call, ToolCallStatus.Failed, 'Use the subject key of one of the items you were given.', false);
    }
    if (input.actionName !== undefined && this.registry.get(input.actionName) === undefined) {
      return this.result(call, ToolCallStatus.Failed, `There is no action called ${input.actionName}.`, false);
    }
    const created: Suggestion | undefined = await this.suggestions.propose({
      agent: run.agent.part,
      subjectKey: input.subjectKey,
      title: input.title,
      body: input.body,
      actionName: input.actionName,
      actionInput: input.actionName === undefined ? undefined : (input.actionInput ?? {}),
      conversationId: run.conversationId,
    });
    this.notifier.suggestionsChanged(await this.suggestions.list(false));
    return this.result(
      call,
      ToolCallStatus.Succeeded,
      created === undefined ? 'There is already a suggestion about this item; nothing was added.' : 'Suggested.',
      false,
    );
  }

  private tools(mode: AgentRunMode): ReadonlyArray<ModelTool> {
    const actions: ReadonlyArray<ModelTool> = this.registry
      .list()
      .filter((action: ActionSummary): boolean => mode === AgentRunMode.Chat || action.effect === ActionEffect.Read)
      .map((action: ActionSummary): ModelTool => ({
        name: toWireToolName(action.name),
        description: `${action.description} (${action.title}; effect: ${action.effect}.)`,
        inputSchema: action.inputSchema,
      }))
      .sort((a: ModelTool, b: ModelTool): number => a.name.localeCompare(b.name));
    return mode === AgentRunMode.Wake ? [...actions, suggestTool] : actions;
  }

  private async closeUnansweredCalls(run: AgentRun): Promise<void> {
    const messages: ReadonlyArray<ChatMessage> = await this.conversations.messages(run.conversationId);
    const last: ChatMessage | undefined = messages.at(-1);
    if (last?.role === ChatRole.Assistant && last.toolCalls.length > 0) {
      await this.append(
        run,
        ChatRole.Tool,
        '',
        [],
        last.toolCalls.map((call: ChatToolCall): ChatToolResult => this.stoppedResult(call)),
        undefined,
      );
    }
  }

  private async recordUsage(run: AgentRun, usage: ModelUsage): Promise<void> {
    try {
      await this.usage.record({
        provider: run.preset,
        model: run.model,
        agent: run.agent.part,
        usage,
        isBackground: run.mode === AgentRunMode.Wake,
      });
      if (run.mode === AgentRunMode.Wake) {
        await this.allowance.announce();
      }
    } catch (error: unknown) {
      this.logger.warn('ai', 'Usage could not be recorded.', error);
    }
  }

  private async log(
    run: AgentRun,
    call: ChatToolCall,
    decision: ActivityDecision,
    outcome: ActivityOutcome,
    detail: string,
  ): Promise<void> {
    await this.activity.append({
      agent: run.agent.part,
      conversationId: run.conversationId,
      actionName: call.name,
      input: call.input,
      decision,
      outcome,
      detail,
    });
  }

  private async append(
    run: AgentRun,
    role: ChatRole,
    text: string,
    toolCalls: ReadonlyArray<ChatToolCall>,
    toolResults: ReadonlyArray<ChatToolResult>,
    replay: ChatReplay | undefined,
    incomplete: boolean = false,
  ): Promise<void> {
    await this.conversations.append(run.conversationId, {
      role,
      text,
      toolCalls,
      toolResults,
      replay,
      at: this.clock.now().toISOString(),
      incomplete: incomplete ? true : undefined,
    });
  }

  // Read through a method: the abort can happen during any await, which narrowing cannot see.
  private isStopped(run: AgentRun): boolean {
    return run.signal.aborted;
  }

  private stoppedResult(call: ChatToolCall): ChatToolResult {
    return this.result(call, ToolCallStatus.Stopped, 'The agent was stopped before this ran.', false);
  }

  private result(call: ChatToolCall, status: ToolCallStatus, content: string, untrusted: boolean): ChatToolResult {
    return { callId: call.id, name: call.name, status, content, output: content, untrusted };
  }

  private stringify(output: unknown): string {
    let text: string;
    try {
      text = typeof output === 'string' ? output : output === undefined ? 'Done.' : JSON.stringify(output);
    } catch {
      text = 'Done, but the result could not be written down.';
    }
    return text.length > resultLimit ? `${text.slice(0, resultLimit)}… (cut short)` : text;
  }

  private emit(
    run: AgentRun,
    kind: AgentEventKind,
    text: string,
    toolCall: ChatToolCall | undefined,
    toolResult: ChatToolResult | undefined,
    finish: RunFinishReason | undefined,
  ): void {
    this.notifier.agentEvent({ conversationId: run.conversationId, kind, text, toolCall, toolResult, finish });
  }
}
