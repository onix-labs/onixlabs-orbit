import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Avatar } from '@pebble/components/avatar/avatar';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import { formatMailDate } from '../../services/format-mail-date';
import { rowKey } from '../../services/row-key';
import { draggedMailType } from './dragged-mail-type';
import type { ListViewport } from './list-viewport';
import { messageRowHeight } from './message-row-height';

/**
 * The messages of a mailbox, one row per conversation: the sender, subject, a preview, the date,
 * and whether it is unread, flagged or has attachments.
 */
/** Rows drawn above and below the screen, so a quick scroll never shows a gap. */
const overscanRows: number = 8;
/** Rows drawn before the list knows its height. */
const unmeasuredRows: number = 60;

@Component({
  selector: 'app-message-list',
  imports: [Avatar, Icon, List, ListItem],
  templateUrl: './message-list.html',
  styleUrl: './message-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageList {
  public readonly rows: InputSignal<ReadonlyArray<MailConversation>> =
    input.required<ReadonlyArray<MailConversation>>();
  public readonly selected: InputSignal<MailMessage | undefined> = input<MailMessage | undefined>(undefined);
  public readonly now: InputSignal<Date> = input<Date>(new Date());
  public readonly open: OutputEmitterRef<MailMessageSummary> = output<MailMessageSummary>();
  /** Rows pinned to the top, by account and message id. */
  public readonly pinned: InputSignal<ReadonlySet<string>> = input<ReadonlySet<string>>(new Set<string>());
  /** The rows chosen for acting on together, by {@link rowKey}. */
  public readonly checked: InputSignal<ReadonlySet<string>> = input<ReadonlySet<string>>(new Set<string>());
  /** ⌘-click (Ctrl-click elsewhere): a row in or out of the selection. */
  public readonly toggleRow: OutputEmitterRef<MailConversation> = output<MailConversation>();
  /** ⇧-click: every row from the last chosen to this one. */
  public readonly extendTo: OutputEmitterRef<MailConversation> = output<MailConversation>();
  /** A row starts being dragged, to drop on a folder. */
  public readonly dragRow: OutputEmitterRef<MailConversation> = output<MailConversation>();
  /** The part on screen; before it is known (as in tests), the first rows are drawn. */
  public readonly viewport: InputSignal<ListViewport | undefined> = input<ListViewport | undefined>(undefined);
  /** A line after the last row, such as "Loading older mail…". */
  public readonly footer: InputSignal<string | undefined> = input<string | undefined>(undefined);

  protected readonly rowHeight: number = messageRowHeight;
  /** The first row drawn. */
  protected readonly start: Signal<number> = computed<number>((): number => {
    const viewport: ListViewport | undefined = this.viewport();
    return viewport === undefined ? 0 : Math.max(0, Math.floor(viewport.top / messageRowHeight) - overscanRows);
  });
  /** Only the rows on screen and a few either side, so a folder of thousands scrolls smoothly. */
  protected readonly visible: Signal<ReadonlyArray<MailConversation>> = computed<ReadonlyArray<MailConversation>>(
    (): ReadonlyArray<MailConversation> => {
      const viewport: ListViewport | undefined = this.viewport();
      const count: number =
        viewport === undefined || viewport.height === 0
          ? unmeasuredRows
          : Math.ceil(viewport.height / messageRowHeight) + 2 * overscanRows;
      return this.rows().slice(this.start(), this.start() + count);
    },
  );

  protected isSelected(row: MailConversation): boolean {
    const open: MailMessage | undefined = this.selected();
    return (
      open !== undefined &&
      row.messages.some(
        (message: MailMessageSummary): boolean => message.id === open.id && message.accountId === open.accountId,
      )
    );
  }

  protected isPinned(row: MailConversation): boolean {
    const pinned: ReadonlySet<string> = this.pinned();
    return row.messages.some((message: MailMessageSummary): boolean =>
      pinned.has(`${message.accountId}/${message.id}`),
    );
  }

  protected isChecked(row: MailConversation): boolean {
    return this.checked().has(rowKey(row));
  }

  protected onClick(event: MouseEvent, row: MailConversation): void {
    if (event.metaKey || event.ctrlKey) {
      this.toggleRow.emit(row);
    } else if (event.shiftKey) {
      this.extendTo.emit(row);
    } else {
      this.open.emit(row.latest);
    }
  }

  // Only Orbit's own type is set, and only the row's key: nothing of the mail leaves the window.
  protected onDragStart(event: DragEvent, row: MailConversation): void {
    event.dataTransfer?.setData(draggedMailType, rowKey(row));
    if (event.dataTransfer !== null) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragRow.emit(row);
  }

  protected senderOf(row: MailConversation): string {
    return row.latest.from.name === '' ? row.latest.from.address || 'Unknown sender' : row.latest.from.name;
  }

  protected dateOf(row: MailConversation): string {
    return formatMailDate(row.latest.receivedAt, this.now());
  }
}
