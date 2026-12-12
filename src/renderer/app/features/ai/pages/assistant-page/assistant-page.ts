import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  type Signal,
  untracked,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationSummary } from '@shared/ai/conversation-summary';

import { AiShell } from '../../components/ai-shell/ai-shell';
import { ConversationList } from '../../components/conversation-list/conversation-list';
import { ConversationView } from '../../components/conversation-view/conversation-view';
import { ChatStore } from '../../services/chat-store';
import { LastConversation } from '../../services/last-conversation';
import { toPartName } from '../../services/to-part-name';

/**
 * The assistant: pick a part's agent, see its conversations (including the ones it started when
 * woken), and chat with it, with tool calls and approvals in line. The parts' Ask buttons open the
 * assistant's side panel instead, beside what the user is looking at.
 */
@Component({
  selector: 'app-assistant-page',
  imports: [AiShell, Button, ConversationList, ConversationView, Select],
  providers: [ChatStore],
  templateUrl: './assistant-page.html',
  styleUrl: './assistant-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistantPage {
  /** The agent to open, from the `agent` query parameter. */
  public readonly agent: InputSignal<string | undefined> = input<string | undefined>(undefined);

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly agentOptions: Signal<ReadonlyArray<SelectOption>>;
  private isStarted: boolean = false;

  public constructor(
    protected readonly store: ChatStore,
    private readonly last: LastConversation,
  ) {
    this.agentOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> =>
      store.agents().map((agent: AgentSummary): SelectOption => ({ value: agent.part, label: agent.name })),
    );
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

  protected async open(id: ConversationId): Promise<void> {
    await this.store.open(id);
  }

  protected async remove(): Promise<void> {
    const id: ConversationId | undefined = this.store.conversationId();
    if (id !== undefined) {
      await this.store.remove(id);
    }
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
