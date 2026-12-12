import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  linkedSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CloseButton } from '@pebble/components/close-button/close-button';
import { Icon } from '@pebble/components/icon/icon';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import { AssistantPanelWidths } from '@shared/models/assistant-panel-widths';

import { AppPath } from '../../../../app-path';
import type { AssistantPanelRequest } from '../../../../shared/parts/assistant-panel-request';
import { AssistantPanelRequests } from '../../../../shared/parts/assistant-panel-requests';
import { ChatStore } from '../../services/chat-store';
import { LastConversation } from '../../services/last-conversation';
import { toPartName } from '../../services/to-part-name';
import { ConversationView } from '../conversation-view/conversation-view';
import type { PanelDrag } from './panel-drag';

/** How far one arrow key press moves the panel's edge, in pixels; Shift moves it four times as far. */
const keyboardStep: number = 16;

/**
 * The assistant beside the part the user is in, so asking about an email or a page doesn't take
 * them away from it. A part's Ask button opens it on that part's agent with what is open attached;
 * View › Show Assistant Panel opens it on the agent of the part showing. Its left edge drags (or
 * takes the arrow keys) to make it wider or narrower; the shell keeps the width and whether it is
 * open.
 */
@Component({
  selector: 'app-assistant-panel',
  imports: [CloseButton, ConversationView, Icon, RouterLink, Select],
  providers: [ChatStore],
  templateUrl: './assistant-panel.html',
  styleUrl: './assistant-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width.px]': 'liveWidth()',
    '[attr.data-dragging]': 'drag() === undefined ? null : ""',
  },
})
export class AssistantPanel {
  /** The part showing beside the panel, if the page is one. */
  public readonly part: InputSignal<OrbitPartName | undefined> = input<OrbitPartName | undefined>(undefined);
  /** The width kept for the panel, in CSS pixels. */
  public readonly width: InputSignal<number> = input<number>(AssistantPanelWidths.Default);
  /** The width the user dragged the panel to, once they let go. */
  public readonly widthChange: OutputEmitterRef<number> = output<number>();
  public readonly closed: OutputEmitterRef<void> = output();

  protected readonly narrowest: number = AssistantPanelWidths.Narrowest;
  protected readonly widest: number = AssistantPanelWidths.Widest;
  protected readonly attached: WritableSignal<AttachedItem | undefined> = signal<AttachedItem | undefined>(undefined);
  /** A question a part wrote (Translate Page's), for the question box. */
  protected readonly draft: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly liveWidth: WritableSignal<number>;
  protected readonly drag: WritableSignal<PanelDrag | undefined> = signal<PanelDrag | undefined>(undefined);
  protected readonly agentOptions: Signal<ReadonlyArray<SelectOption>>;
  /** The assistant's own page, on the same agent and conversation. */
  protected readonly fullPageLink: ReadonlyArray<string> = ['/', AppPath.Assistant];
  private isStarted: boolean = false;
  private hasShownAgent: boolean = false;
  private showing: Promise<void> = Promise.resolve();

  public constructor(
    protected readonly store: ChatStore,
    private readonly last: LastConversation,
    requests: AssistantPanelRequests,
  ) {
    this.liveWidth = linkedSignal<number>((): number => this.width());
    this.agentOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> =>
      store.agents().map((agent: AgentSummary): SelectOption => ({ value: agent.part, label: agent.name })),
    );
    // An Ask while the panel is open, or the one that opened it; otherwise the part beside it.
    effect((): void => {
      const request: AssistantPanelRequest | undefined = requests.pending();
      untracked((): void => {
        if (request !== undefined) {
          requests.take();
          this.attached.set(request.item);
          this.draft.set(request.question);
          this.queueShow(request.part);
        } else if (!this.hasShownAgent) {
          this.queueShow(this.part() ?? last.part);
        }
        this.hasShownAgent = true;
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

  protected close(): void {
    this.closed.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step: number = event.shiftKey ? keyboardStep * 4 : keyboardStep;
    let next: number;
    // The edge is on the panel's left, so moving it left makes the panel wider.
    switch (event.key) {
      case 'ArrowLeft':
        next = this.liveWidth() + step;
        break;
      case 'ArrowRight':
        next = this.liveWidth() - step;
        break;
      case 'Home':
        next = this.widest;
        break;
      case 'End':
        next = this.narrowest;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.resize(next);
    this.widthChange.emit(this.liveWidth());
  }

  protected resetWidth(): void {
    this.resize(AssistantPanelWidths.Default);
    this.widthChange.emit(this.liveWidth());
  }

  protected startDrag(event: PointerEvent): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    this.drag.set({ startX: event.clientX, startWidth: this.liveWidth() });
  }

  protected moveDrag(event: PointerEvent): void {
    const drag: PanelDrag | undefined = this.drag();
    if (drag !== undefined) {
      this.resize(drag.startWidth - (event.clientX - drag.startX));
    }
  }

  protected endDrag(event: PointerEvent): void {
    if (this.drag() === undefined) {
      return;
    }
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    this.drag.set(undefined);
    this.widthChange.emit(this.liveWidth());
  }

  private resize(width: number): void {
    this.liveWidth.set(Math.round(Math.min(this.widest, Math.max(this.narrowest, width))));
  }

  // One at a time, so an Ask that arrives while the panel is still starting waits for it.
  private queueShow(part: OrbitPartName): void {
    const previous: Promise<void> = this.showing;
    this.showing = (async (): Promise<void> => {
      await previous;
      await this.show(part);
    })();
  }

  /** Shows the part's agent, keeping the open conversation when it is the same agent's. */
  private async show(part: OrbitPartName): Promise<void> {
    const reopened: ConversationId | undefined = this.last.conversationOf(part);
    if (!this.isStarted) {
      await this.store.start(part);
      this.isStarted = true;
    } else if (part === this.store.agentPart()) {
      return;
    } else {
      await this.store.selectAgent(part);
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
