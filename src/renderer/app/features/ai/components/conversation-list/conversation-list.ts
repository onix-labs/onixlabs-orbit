import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import type { ConversationId } from '@shared/ai/conversation-id';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import type { ConversationSummary } from '@shared/ai/conversation-summary';

/**
 * An agent's conversations, newest first, including the ones it started when woken.
 */
@Component({
  selector: 'app-conversation-list',
  imports: [DatePipe, List, ListItem],
  templateUrl: './conversation-list.html',
  styleUrl: './conversation-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConversationList {
  public readonly conversations: InputSignal<ReadonlyArray<ConversationSummary>> =
    input.required<ReadonlyArray<ConversationSummary>>();
  public readonly selectedId: InputSignal<ConversationId | undefined> = input<ConversationId | undefined>(undefined);
  public readonly selected: OutputEmitterRef<ConversationId> = output<ConversationId>();

  protected readonly wake: ConversationOrigin = ConversationOrigin.Wake;
}
