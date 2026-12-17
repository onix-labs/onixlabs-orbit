import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  linkedSignal,
  signal,
  model,
  type ModelSignal,
  type Signal,
  untracked,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { TextArea } from '@pebble/components/text-area/text-area';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { ChatFile } from '@shared/ai/chat-file';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import { chatFileLimits } from '@shared/ai/chat-file-limits';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { ConversationId } from '@shared/ai/conversation-id';

import { AppPath } from '../../../../app-path';
import type { PreparedQuestion } from '../../../../shared/parts/prepared-question';
import { AiPath } from '../../ai-path';
import { AssistantState } from '../../services/assistant-state';
import { ChatStore } from '../../services/chat-store';
import { ModelMenu } from '../../services/model-menu';
import { PrivateSharingConsent } from '../../services/private-sharing-consent';
import type { QuestionFileReading } from '../../services/question-file-reading';
import { readQuestionFile } from '../../services/read-question-file';
import { SetupOffer } from '../../services/setup-offer';
import { TranscriptItemKind } from '../../services/transcript-item-kind';
import { UnfinishedReason } from '../../services/unfinished-reason';
import { AnswerText } from '../answer-text/answer-text';
import { ApprovalCard } from '../approval-card/approval-card';
import { ModelPicker } from '../model-picker/model-picker';
import type { FirstQuestion } from '../setup-guide/first-question';
import { SetupGuide } from '../setup-guide/setup-guide';
import { ToolCallCard } from '../tool-call-card/tool-call-card';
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
 * The open conversation with an agent: why it can't chat (if it can't), the transcript with tool
 * calls and approvals in line, and the question box with what is attached to it. The assistant's
 * page and its side panel both show it, each around its own `ChatStore`.
 */
@Component({
  selector: 'app-conversation-view',
  imports: [
    AnswerText,
    ApprovalCard,
    Badge,
    Button,
    Chip,
    Icon,
    ModelPicker,
    Notice,
    ReactiveFormsModule,
    RouterLink,
    SetupGuide,
    TextArea,
    ToolCallCard,
  ],
  templateUrl: './conversation-view.html',
  styleUrl: './conversation-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConversationView {
  /** What the next question is about, handed over by a part's Ask button; cleared once it is asked. */
  public readonly attached: ModelSignal<AttachedItem | undefined> = model<AttachedItem | undefined>(undefined);
  /**
   * A question a part wrote: put in the box, then let go, and sent at once when it says so
   * (Translate Page's). One that cannot go yet (no AI set up) stays in the box.
   */
  public readonly draft: ModelSignal<PreparedQuestion | undefined> = model<PreparedQuestion | undefined>(undefined);

  protected readonly kinds: typeof TranscriptItemKind = TranscriptItemKind;
  protected readonly fileKinds: typeof ChatFileKind = ChatFileKind;
  /** The pictures and text files added to the next question; cleared once it is asked. */
  protected readonly files: WritableSignal<ReadonlyArray<ChatFile>> = signal<ReadonlyArray<ChatFile>>([]);
  /** Whether files are being dragged over the question box. */
  protected readonly isDraggingFiles: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly reasons: typeof UnfinishedReason = UnfinishedReason;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly agentsLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Agents];
  protected readonly connectionsLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Connections];
  protected readonly usageLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Usage];
  protected readonly form: FormGroup<ComposerFormControls>;
  /** The question being reworded, by its place among the conversation's messages. */
  protected readonly editForm: FormGroup<ComposerFormControls>;
  protected readonly editingIndex: WritableSignal<number | undefined>;
  protected readonly unfinishedNotice: Signal<UnfinishedNotice | undefined>;
  protected readonly activity: Signal<string>;
  protected readonly approvals: Signal<ReadonlyArray<ApprovalRequest>>;
  protected readonly isBackgroundPaused: Signal<boolean>;
  protected readonly isRefreshingModels: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether no AI is connected yet, so the agents cannot run. */
  protected readonly hasNoConnection: Signal<boolean>;
  /** Whether to show the first-run setup: offered until the user leaves it, while nothing is connected. */
  protected readonly isSetupShown: Signal<boolean>;
  /**
   * Whether the private window's note is up: the first question sent from a private window waits
   * for the user to agree that it, and the page attached, goes to the AI service.
   */
  protected readonly isPrivateNoteShown: WritableSignal<boolean> = signal<boolean>(false);
  /** The AI service the agent answers through, as the private window's note names it. */
  protected readonly serviceName: Signal<string>;
  private readonly filePicker: Signal<ElementRef<HTMLInputElement>> = viewChild.required('filePicker', {
    read: ElementRef<HTMLInputElement>,
  });

  public constructor(
    protected readonly store: ChatStore,
    private readonly state: AssistantState,
    private readonly toasts: PebbleToasts,
    private readonly setup: SetupOffer,
    private readonly consent: PrivateSharingConsent,
    models: ModelMenu,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.hasNoConnection = computed<boolean>((): boolean => models.isLoaded() && models.connections().length === 0);
    this.isSetupShown = computed<boolean>((): boolean => this.hasNoConnection() && !setup.isClosed());
    this.serviceName = computed<string>((): string => store.connectionLabel() ?? 'the AI service you connected');
    this.form = formBuilder.group<ComposerFormControls>({ text: formBuilder.control<string>('') });
    this.editForm = formBuilder.group<ComposerFormControls>({ text: formBuilder.control<string>('') });
    // Opening another conversation leaves any rewording behind.
    this.editingIndex = linkedSignal<ConversationId | undefined, number | undefined>({
      source: store.conversationId,
      computation: (): number | undefined => undefined,
    });
    this.approvals = computed<ReadonlyArray<ApprovalRequest>>((): ReadonlyArray<ApprovalRequest> => {
      const id: ConversationId | undefined = store.conversationId();
      return state
        .approvals()
        .filter((approval: ApprovalRequest): boolean => id !== undefined && approval.conversationId === id);
    });
    this.isBackgroundPaused = computed<boolean>((): boolean => state.budget()?.isPaused ?? false);
    this.unfinishedNotice = computed<UnfinishedNotice | undefined>((): UnfinishedNotice | undefined => {
      const reason: UnfinishedReason | undefined = store.unfinished();
      return reason === undefined ? undefined : unfinishedNotices.get(reason);
    });
    this.activity = computed<string>((): string =>
      store.running() && this.approvals().length > 0 ? 'Waiting for your answer…' : store.activity(),
    );
    // The form lives outside the signal graph, so the written question is copied into it once.
    effect((): void => {
      const question: PreparedQuestion | undefined = this.draft();
      if (question !== undefined) {
        untracked((): void => {
          this.form.controls.text.setValue(question.text);
          this.draft.set(undefined);
          if (question.send) {
            void this.send();
          }
        });
      }
    });
    void state.start();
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

  protected async send(): Promise<void> {
    const text: string = this.form.controls.text.value;
    if (text.trim() === '' || !this.store.canChat() || this.store.running()) {
      return;
    }
    if (this.store.isPrivate && !this.consent.isGiven()) {
      this.isPrivateNoteShown.set(true);
      return;
    }
    this.isPrivateNoteShown.set(false);
    const attached: AttachedItem | undefined = this.attached();
    const files: ReadonlyArray<ChatFile> = this.files();
    this.form.controls.text.setValue('');
    this.attached.set(undefined);
    this.files.set([]);
    await this.store.send(text, attached, files.length === 0 ? undefined : files);
  }

  /** The user agreed to the private window's note: the question goes, and later ones go unasked. */
  protected async sendPrivately(): Promise<void> {
    this.consent.give();
    await this.send();
  }

  /** The user would rather not: the question and what is attached stay, unsent. */
  protected keepPrivate(): void {
    this.isPrivateNoteShown.set(false);
  }

  protected detach(): void {
    this.attached.set(undefined);
  }

  protected chooseFiles(): void {
    this.filePicker().nativeElement.click();
  }

  protected async filesChosen(): Promise<void> {
    const picker: HTMLInputElement = this.filePicker().nativeElement;
    const chosen: ReadonlyArray<File> = [...(picker.files ?? [])];
    // Emptied so the same file can be chosen again after it is removed.
    picker.value = '';
    await this.addFiles(chosen);
  }

  protected dragOver(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files') === true) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      this.isDraggingFiles.set(true);
    }
  }

  protected dragLeave(event: DragEvent): void {
    const target: EventTarget | null = event.currentTarget;
    if (!(target instanceof Node && event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) {
      this.isDraggingFiles.set(false);
    }
  }

  protected async dropped(event: DragEvent): Promise<void> {
    if (event.dataTransfer?.types.includes('Files') !== true) {
      return;
    }
    // Otherwise the window would open the file in place of Orbit.
    event.preventDefault();
    this.isDraggingFiles.set(false);
    await this.addFiles([...event.dataTransfer.files]);
  }

  protected removeFile(index: number): void {
    this.files.update((files: ReadonlyArray<ChatFile>): ReadonlyArray<ChatFile> =>
      files.filter((_file: ChatFile, at: number): boolean => at !== index),
    );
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

  private async addFiles(chosen: ReadonlyArray<File>): Promise<void> {
    for (const file of chosen) {
      if (this.files().length >= chatFileLimits.filesPerQuestion) {
        this.toasts.show(
          `A question can carry up to ${String(chatFileLimits.filesPerQuestion)} files, so “${file.name}” wasn’t added.`,
          Intent.Warning,
        );
        return;
      }
      const reading: QuestionFileReading = await readQuestionFile(file, this.store.readsImages());
      const added: ChatFile | undefined = reading.file;
      if (added === undefined) {
        this.toasts.show(reading.problem ?? `“${file.name}” wasn’t added.`, Intent.Warning);
      } else {
        this.files.update((files: ReadonlyArray<ChatFile>): ReadonlyArray<ChatFile> => [...files, added]);
      }
    }
  }
}
