import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  type Signal,
  linkedSignal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { Notice } from '@pebble/components/notice/notice';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { TextArea } from '@pebble/components/text-area/text-area';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationSummary } from '@shared/ai/conversation-summary';

import { AppPath } from '../../../../app-path';
import { AssistantHandoff } from '../../../../shared/parts/assistant-handoff';
import { AiPath } from '../../ai-path';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { AnswerText } from '../../components/answer-text/answer-text';
import { ApprovalCard } from '../../components/approval-card/approval-card';
import { ConversationList } from '../../components/conversation-list/conversation-list';
import { ModelPicker } from '../../components/model-picker/model-picker';
import type { FirstQuestion } from '../../components/setup-guide/first-question';
import { SetupGuide } from '../../components/setup-guide/setup-guide';
import { ToolCallCard } from '../../components/tool-call-card/tool-call-card';
import { AssistantState } from '../../services/assistant-state';
import { ChatStore } from '../../services/chat-store';
import { LastConversation } from '../../services/last-conversation';
import { ModelMenu } from '../../services/model-menu';
import { SetupOffer } from '../../services/setup-offer';
import { toPartName } from '../../services/to-part-name';
import { TranscriptItemKind } from '../../services/transcript-item-kind';
import { UnfinishedReason } from '../../services/unfinished-reason';
import type { ComposerFormControls } from './composer-form-controls';
import type { UnfinishedNotice } from './unfinished-notice';

const unfinishedNotices: ReadonlyMap<UnfinishedReason, UnfinishedNotice> = new Map<UnfinishedReason, UnfinishedNotice>([
  [
    UnfinishedReason.StepLimit,
    {
      heading: 'The agent paused',
      body: 'It took as many steps as it may in one go. It can carry on from where it stopped.',
    },
  ],
  [UnfinishedReason.Stopped, { heading: 'You stopped the agent', body: 'It can carry on from where it stopped.' }],
  [
    UnfinishedReason.BudgetReached,
    {
      heading: 'Stopped at the background budget',
      body: 'The budget for work agents do by themselves ran out. You can have it carry on now.',
    },
  ],
  [UnfinishedReason.Unknown, { heading: 'This answer is not finished', body: 'The agent can carry on from here.' }],
]);

/**
 * The assistant: pick a part's agent, see its conversations (including the ones it started when
 * woken), and chat with it, with tool calls and approvals in line. Opened from a part's Ask button,
 * the question starts with what the user had open attached, as a chip they can remove.
 */
@Component({
  selector: 'app-assistant-page',
  imports: [
    AiShell,
    AnswerText,
    ApprovalCard,
    Badge,
    Button,
    Chip,
    ConversationList,
    ModelPicker,
    Notice,
    ReactiveFormsModule,
    RouterLink,
    Select,
    SetupGuide,
    TextArea,
    ToolCallCard,
  ],
  providers: [ChatStore],
  templateUrl: './assistant-page.html',
  styleUrl: './assistant-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistantPage {
  /** The agent to open, from the `agent` query parameter (see `AssistantLauncher`). */
  public readonly agent: InputSignal<string | undefined> = input<string | undefined>(undefined);

  protected readonly kinds: typeof TranscriptItemKind = TranscriptItemKind;
  protected readonly reasons: typeof UnfinishedReason = UnfinishedReason;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly agentsLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Agents];
  protected readonly form: FormGroup<ComposerFormControls>;
  /** The question being reworded, by its place among the conversation's messages. */
  protected readonly editForm: FormGroup<ComposerFormControls>;
  protected readonly editingIndex: WritableSignal<number | undefined>;
  protected readonly unfinishedNotice: Signal<UnfinishedNotice | undefined>;
  protected readonly activity: Signal<string>;
  protected readonly agentOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly approvals: Signal<ReadonlyArray<ApprovalRequest>>;
  protected readonly isBackgroundPaused: Signal<boolean>;
  protected readonly usageLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Usage];
  /** What the next question is about, handed over by a part's Ask button. */
  protected readonly attached: WritableSignal<AttachedItem | undefined>;
  protected readonly isRefreshingModels: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether no AI is connected yet, so the agents cannot run. */
  protected readonly hasNoConnection: Signal<boolean>;
  /** Whether to show the first-run setup: offered until the user leaves it, while nothing is connected. */
  protected readonly isSetupShown: Signal<boolean>;
  private isStarted: boolean = false;

  public constructor(
    protected readonly store: ChatStore,
    private readonly state: AssistantState,
    private readonly last: LastConversation,
    private readonly toasts: PebbleToasts,
    private readonly setup: SetupOffer,
    models: ModelMenu,
    handoff: AssistantHandoff,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.attached = signal<AttachedItem | undefined>(handoff.take());
    this.form = formBuilder.group<ComposerFormControls>({ text: formBuilder.control<string>('') });
    this.editForm = formBuilder.group<ComposerFormControls>({ text: formBuilder.control<string>('') });
    // Opening another conversation leaves any rewording behind.
    this.editingIndex = linkedSignal<ConversationId | undefined, number | undefined>({
      source: store.conversationId,
      computation: (): number | undefined => undefined,
    });
    this.agentOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> =>
      store.agents().map((agent: AgentSummary): SelectOption => ({ value: agent.part, label: agent.name })),
    );
    this.approvals = computed<ReadonlyArray<ApprovalRequest>>((): ReadonlyArray<ApprovalRequest> => {
      const id: ConversationId | undefined = store.conversationId();
      return state
        .approvals()
        .filter((approval: ApprovalRequest): boolean => id !== undefined && approval.conversationId === id);
    });
    this.hasNoConnection = computed<boolean>((): boolean => models.isLoaded() && models.connections().length === 0);
    this.isSetupShown = computed<boolean>((): boolean => this.hasNoConnection() && !setup.isClosed());
    this.isBackgroundPaused = computed<boolean>((): boolean => state.budget()?.isPaused ?? false);
    this.unfinishedNotice = computed<UnfinishedNotice | undefined>((): UnfinishedNotice | undefined => {
      const reason: UnfinishedReason | undefined = store.unfinished();
      return reason === undefined ? undefined : unfinishedNotices.get(reason);
    });
    this.activity = computed<string>((): string =>
      store.running() && this.approvals().length > 0 ? 'Waiting for your answer…' : store.activity(),
    );
    void state.start();
    // Without an agent in the address (the side strip), the one last shown, with its conversation.
    effect((): void => {
      const part: OrbitPartName = toPartName(this.agent(), last.part);
      untracked((): void => {
        void this.show(part);
      });
    });
    effect((): void => {
      const part: OrbitPartName = store.agentPart();
      const id: ConversationId | undefined = store.conversationId();
      if (this.isStarted) {
        last.remember(part, id);
      }
    });
  }

  protected async chooseAgent(value: string): Promise<void> {
    await this.store.selectAgent(toPartName(value, this.store.agentPart()));
  }

  protected openSetup(): void {
    this.setup.reopen();
  }

  protected async closeSetup(): Promise<void> {
    this.setup.close();
    await this.store.reloadAgents();
  }

  /**
   * Asks the setup's first question: the agents it switched on are read again, and the question
   * goes to the chosen one in a new conversation.
   * @param question The agent and the question.
   */
  protected async askFirst(question: FirstQuestion): Promise<void> {
    this.setup.close();
    await this.store.reloadAgents();
    await this.store.selectAgent(question.agent);
    await this.store.send(question.text);
  }

  protected async refreshModels(): Promise<void> {
    this.isRefreshingModels.set(true);
    try {
      const result: ConnectionTestResult | undefined = await this.store.refreshModels();
      if (result !== undefined) {
        this.toasts.show(result.message, result.ok ? Intent.Success : Intent.Danger);
      }
    } finally {
      this.isRefreshingModels.set(false);
    }
  }

  protected async open(id: ConversationId): Promise<void> {
    await this.store.open(id);
  }

  protected async remove(): Promise<void> {
    const id: ConversationId | undefined = this.store.conversationId();
    if (id !== undefined) {
      await this.store.remove(id);
    }
  }

  protected async send(): Promise<void> {
    const text: string = this.form.controls.text.value;
    if (text.trim() === '' || !this.store.canChat() || this.store.running()) {
      return;
    }
    const attached: AttachedItem | undefined = this.attached();
    this.form.controls.text.setValue('');
    this.attached.set(undefined);
    await this.store.send(text, attached);
  }

  protected detach(): void {
    this.attached.set(undefined);
  }

  protected async sendOnEnter(event: Event): Promise<void> {
    if (event instanceof KeyboardEvent && event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      await this.send();
    }
  }

  protected async resume(): Promise<void> {
    await this.store.resume();
  }

  protected async tryAgain(): Promise<void> {
    await this.store.tryAgain();
  }

  protected async copy(text: string): Promise<void> {
    await this.store.copy(text);
    this.toasts.show('Copied the answer.', Intent.Success);
  }

  protected startEdit(messageIndex: number, text: string): void {
    this.editForm.controls.text.setValue(text);
    this.editingIndex.set(messageIndex);
  }

  protected cancelEdit(): void {
    this.editingIndex.set(undefined);
  }

  protected async saveEdit(messageIndex: number): Promise<void> {
    const text: string = this.editForm.controls.text.value;
    if (text.trim() === '' || !this.store.canChat()) {
      return;
    }
    this.editingIndex.set(undefined);
    await this.store.branch(messageIndex, text);
  }

  protected async stop(): Promise<void> {
    await this.store.stop();
  }

  protected async answer(approval: ApprovalRequest, decision: ApprovalDecision): Promise<void> {
    await this.state.answer(approval.id, decision);
  }

  private async show(part: OrbitPartName): Promise<void> {
    const reopened: ConversationId | undefined = this.last.conversationOf(part);
    if (this.isStarted) {
      await this.store.selectAgent(part);
    } else {
      await this.store.start(part);
      this.isStarted = true;
    }
    if (
      reopened !== undefined &&
      this.store.conversations().some((each: ConversationSummary): boolean => each.id === reopened)
    ) {
      await this.store.open(reopened);
    }
    this.last.remember(this.store.agentPart(), this.store.conversationId());
  }
}
