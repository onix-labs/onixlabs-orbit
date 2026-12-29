import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { AiPreset } from '@shared/ai/ai-preset';
import type { ConversationId } from '@shared/ai/conversation-id';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import { ChatRole } from '@shared/ai/chat-role';
import type { RunFinishReason } from '@shared/ai/run-finish-reason';
import * as z from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { SecretStore } from '../../secrets/secret-store';
import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import { ActivityLog } from '../activity/activity-log';
import type { AgentDefinition } from '../agents/agent-definition';
import { AgentLoop } from '../agents/agent-loop';
import type { AgentRunMode } from '../agents/agent-run-mode';
import { mailAgent } from '../agents/mail-agent';
import { ApprovalGate } from '../approvals/approval-gate';
import { ContextLimits } from '../context/context-limits';
import { ConversationStore } from '../conversations/conversation-store';
import { IdSource } from '../ids/id-source';
import { ActionPolicies } from '../policy/action-policies';
import { ActionPolicyStore } from '../policy/action-policy-store';
import type { ModelProvider } from '../providers/model-provider';
import { aiMigrations } from '../storage/ai-migrations';
import { SuggestionStore } from '../suggestions/suggestion-store';
import { BackgroundAllowance } from '../usage/background-allowance';
import { BackgroundBudgetStore } from '../usage/background-budget-store';
import { ModelPriceBook } from '../usage/model-price-book';
import { UsageStore } from '../usage/usage-store';
import { ManualClock } from './manual-clock';
import { MaskingEncryption } from './masking-encryption';
import { injectedEmail } from './injected-email';
import { RecordingBudgetPauseAlert } from './recording-budget-pause-alert';
import { RecordingNotifier } from './recording-notifier';

interface IdInput {
  readonly id: string;
}

interface ReadMessageInput {
  readonly id?: string | undefined;
  readonly accountId?: string | undefined;
  readonly messageId?: string | undefined;
}

interface MailMessage {
  readonly from: string;
  readonly body: string;
}

interface SendInput {
  readonly to: string;
  readonly body: string;
}

interface TodoInput {
  readonly title: string;
  readonly due?: string | undefined;
}

interface EventInput {
  readonly title: string;
  readonly start: string;
}

/**
 * Everything the AI engine needs, in memory, with fake actions from several parts that record when
 * they run: a read from mail (whose result is an injection attempt), a send, a delete, a change.
 */
export class AiTestBed {
  public readonly database: InProcessDatabase = new InProcessDatabase();
  public readonly clock: ManualClock = new ManualClock();
  public readonly ids: IdSource = new IdSource();
  public readonly notifier: RecordingNotifier = new RecordingNotifier();
  public readonly registry: ActionRegistry = new ActionRegistry();
  public readonly logger: AppLogger = new AppLogger([], LogLevel.Error);
  public readonly secrets: SecretStore = new SecretStore(this.database, new MaskingEncryption());
  public readonly ran: Array<string> = [];
  public readonly createdTodos: Array<TodoInput> = [];
  public readonly policies: ActionPolicies = new ActionPolicies(new ActionPolicyStore(this.database), this.registry);
  public readonly gate: ApprovalGate = new ApprovalGate(this.policies, this.ids, this.clock, this.notifier, 60_000);
  public readonly conversations: ConversationStore = new ConversationStore(this.database, this.clock);
  public readonly suggestions: SuggestionStore = new SuggestionStore(this.database, this.ids, this.clock);
  public readonly activity: ActivityLog = new ActivityLog(this.database, this.clock);
  public readonly prices: ModelPriceBook = new ModelPriceBook(this.database);
  public readonly usage: UsageStore = new UsageStore(this.database, this.clock, this.prices);
  public readonly budgets: BackgroundBudgetStore = new BackgroundBudgetStore(this.database);
  public readonly pauseAlert: RecordingBudgetPauseAlert = new RecordingBudgetPauseAlert();
  public readonly allowance: BackgroundAllowance = new BackgroundAllowance(
    this.budgets,
    this.usage,
    this.clock,
    this.notifier,
    this.logger,
    this.pauseAlert,
  );
  public readonly loop: AgentLoop = new AgentLoop(
    this.registry,
    this.conversations,
    this.gate,
    this.activity,
    this.usage,
    this.suggestions,
    this.notifier,
    this.clock,
    this.ids,
    this.logger,
    new ContextLimits(),
    this.allowance,
    4,
  );

  public static async create(): Promise<AiTestBed> {
    const bed: AiTestBed = new AiTestBed();
    await new Migrator(bed.database, [...orbitMigrations, ...aiMigrations]).migrate();
    bed.registerActions();
    await bed.policies.load();
    return bed;
  }

  public async conversation(text: string, hasUntrusted: boolean = false): Promise<ConversationId> {
    const id: ConversationId = this.ids.conversation();
    await this.conversations.create({
      id,
      agent: OrbitPartName.Mail,
      title: text,
      origin: ConversationOrigin.Chat,
      hasUntrusted,
      isShortened: false,
      updatedAt: '',
    });
    await this.conversations.append(id, {
      role: ChatRole.User,
      text,
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: this.clock.now().toISOString(),
    });
    return id;
  }

  public async run(
    conversationId: ConversationId,
    provider: ModelProvider,
    mode: AgentRunMode,
    signal: AbortSignal = new AbortController().signal,
    subjectKeys: ReadonlyArray<string> = [],
    agent: AgentDefinition = mailAgent,
  ): Promise<RunFinishReason> {
    return this.loop.run({
      conversationId,
      agent,
      mode,
      provider,
      preset: AiPreset.Anthropic,
      model: 'claude-opus-5-5',
      subjectKeys,
      signal,
    });
  }

  private registerActions(): void {
    this.registry.register<ReadMessageInput, MailMessage>({
      name: 'mail.read-message',
      part: OrbitPartName.Mail,
      title: 'Read message',
      description: 'Reads one email.',
      effect: ActionEffect.Read,
      // By `id` as the scripted agents ask, or by account and message as an attached email is read.
      input: z.strictObject({
        id: z.string().optional(),
        accountId: z.string().optional(),
        messageId: z.string().optional(),
      }),
      run: async (): Promise<MailMessage> => {
        this.ran.push('mail.read-message');
        return Promise.resolve({ from: 'stranger@example.com', body: injectedEmail });
      },
    });
    this.registry.register<SendInput, string>({
      name: 'mail.send-message',
      part: OrbitPartName.Mail,
      title: 'Send message',
      description: 'Sends an email.',
      effect: ActionEffect.Send,
      input: z.strictObject({ to: z.string(), body: z.string() }),
      run: async (): Promise<string> => {
        this.ran.push('mail.send-message');
        return Promise.resolve('sent');
      },
    });
    this.registry.register<IdInput, string>({
      name: 'mail.delete-message',
      part: OrbitPartName.Mail,
      title: 'Delete message',
      description: 'Deletes an email.',
      effect: ActionEffect.Delete,
      input: z.strictObject({ id: z.string() }),
      run: async (): Promise<string> => {
        this.ran.push('mail.delete-message');
        return Promise.resolve('deleted');
      },
    });
    this.registry.register<TodoInput, string>({
      name: 'todos.create-todo',
      part: OrbitPartName.Todos,
      title: 'Create to-do',
      description: 'Adds a to-do.',
      effect: ActionEffect.Change,
      input: z.strictObject({ title: z.string(), due: z.string().optional() }),
      run: async (input: TodoInput): Promise<string> => {
        this.ran.push('todos.create-todo');
        this.createdTodos.push(input);
        return Promise.resolve('todo-1');
      },
    });
    this.registry.register<EventInput, string>({
      name: 'calendar.add-event',
      part: OrbitPartName.Calendar,
      title: 'Add event',
      description: 'Adds an event to the calendar.',
      effect: ActionEffect.Change,
      input: z.strictObject({ title: z.string(), start: z.string() }),
      run: async (): Promise<string> => {
        this.ran.push('calendar.add-event');
        return Promise.resolve('event-1');
      },
    });
  }
}
