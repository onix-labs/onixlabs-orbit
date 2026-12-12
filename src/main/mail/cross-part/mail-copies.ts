import type { CopiedMessage } from '@shared/mail/copied-message';
import { formatAddressList } from '@shared/mail/format-address-list';
import { htmlToText } from '@shared/mail/html-to-text';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MessageRef } from '@shared/mail/message-ref';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';

import type { ActionRegistry } from '../../actions/action-registry';
import type { MailService } from '../mail-service';
import { invokePartAction } from './invoke-part-action';
import type { TitledItem } from './titled-item';
import { titledItemSchema } from './titled-item-schema';

/** Enough of the message to remember what the to-do is about. */
const todoExcerptLength: number = 600;
/** Notes take long text, but a whole newsletter is rarely what anyone wants kept. */
const noteTextLength: number = 100_000;
const titleLength: number = 200;

/**
 * Makes a to-do or a note from a message, through the to-dos and notes parts' actions. The text
 * goes in as the user's own copy: it is only ever shown, and an agent reading the note later
 * treats it as untrusted like any note. A to-do also keeps the message as its source, which opens
 * it again in Mail.
 */
export class MailCopies {
  public constructor(
    private readonly mail: MailService,
    private readonly actions: ActionRegistry,
  ) {}

  public async createTodo(ref: MessageRef): Promise<CopiedMessage> {
    const message: MailMessage = await this.mail.getMessage(ref);
    const excerpt: string = this.textOf(message).slice(0, todoExcerptLength).trim();
    const created: TitledItem = titledItemSchema.parse(
      await invokePartAction(this.actions, 'todos.create-todo', {
        todo: {
          title: this.titleOf(message),
          notes: [`From ${this.senderOf(message)}, ${message.receivedAt.slice(0, 10)}`, excerpt]
            .filter((line: string): boolean => line !== '')
            .join('\n\n'),
          tags: ['email'],
          source: {
            kind: TodoSourceKind.Mail,
            accountId: message.accountId,
            messageId: message.id,
            subject: message.subject.slice(0, 1000),
            from: message.from.address.slice(0, 320),
            receivedAt: message.receivedAt,
          },
        },
      }),
    );
    return { title: created.title };
  }

  public async saveToNotes(ref: MessageRef): Promise<CopiedMessage> {
    const message: MailMessage = await this.mail.getMessage(ref);
    const header: ReadonlyArray<string> = [
      `**From:** ${this.senderOf(message)}  `,
      `**To:** ${formatAddressList(message.to)}  `,
      `**Date:** ${message.receivedAt}`,
    ];
    const created: TitledItem = titledItemSchema.parse(
      await invokePartAction(this.actions, 'notes.create-note', {
        title: this.titleOf(message),
        body: `${header.join('\n')}\n\n${this.textOf(message).slice(0, noteTextLength).trim()}\n`,
        tags: ['email'],
      }),
    );
    return { title: created.title };
  }

  private titleOf(message: MailMessage): string {
    const subject: string = message.subject.replace(/\s+/g, ' ').trim();
    return (subject === '' ? `Email from ${this.senderOf(message)}` : subject).slice(0, titleLength);
  }

  private senderOf(message: MailMessage): string {
    return message.from.name === '' ? message.from.address : `${message.from.name} <${message.from.address}>`;
  }

  private textOf(message: MailMessage): string {
    return message.body.kind === MailBodyKind.Html ? htmlToText(message.body.content) : message.body.content;
  }
}
