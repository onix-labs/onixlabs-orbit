import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Avatar } from '@pebble/components/avatar/avatar';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import { formatMailDate } from '../../services/format-mail-date';

/**
 * The messages of a mailbox, one row per conversation: the sender, subject, a preview, the date,
 * and whether it is unread, flagged or has attachments.
 */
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

  protected isSelected(row: MailConversation): boolean {
    const open: MailMessage | undefined = this.selected();
    return (
      open !== undefined &&
      row.messages.some(
        (message: MailMessageSummary): boolean => message.id === open.id && message.accountId === open.accountId,
      )
    );
  }

  protected senderOf(row: MailConversation): string {
    return row.latest.from.name === '' ? row.latest.from.address || 'Unknown sender' : row.latest.from.name;
  }

  protected dateOf(row: MailConversation): string {
    return formatMailDate(row.latest.receivedAt, this.now());
  }
}
