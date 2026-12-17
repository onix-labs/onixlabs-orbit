import { ActionEffect } from '@shared/actions/action-effect';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import type { IdSource } from '../ids/id-source';
import { isUntrustedSource } from '../untrusted/is-untrusted-source';
import { wrapUntrusted } from '../untrusted/wrap-untrusted';
import { AttachmentReadError } from './attachment-read-error';
import type { AttachmentReading } from './attachment-reading';

const contentLimit: number = 30000;
const readActions: ReadonlyMap<AttachmentKind, string> = new Map<AttachmentKind, string>([
  [AttachmentKind.Email, 'mail.read-message'],
  [AttachmentKind.Page, 'browser.read-page'],
  [AttachmentKind.Note, 'notes.read-note'],
  [AttachmentKind.Event, 'calendar.read-event'],
  [AttachmentKind.Todo, 'todos.read-todo'],
]);
// A private window's page is read by the browser's internal action, which no agent can reach.
const privatePageRead: string = 'browser.read-private-page';
const nouns: ReadonlyMap<AttachmentKind, string> = new Map<AttachmentKind, string>([
  [AttachmentKind.Email, 'email'],
  [AttachmentKind.Page, 'page'],
  [AttachmentKind.Note, 'note'],
  [AttachmentKind.Event, 'event'],
  [AttachmentKind.Todo, 'to-do'],
]);

/**
 * Reads the item a question is about (the open email, the page on screen, the open note, the event
 * or to-do being looked at) through its part's own read action, exactly as an agent would read it, and fences it as untrusted just as
 * that action's result is fenced. The user attached it, so it is read without the approval gate;
 * only reads are ever run here. A page attached in a private window is read from that window's tab
 * by the browser's internal action, since agents' own actions never see private windows.
 */
export class AttachmentReader {
  public constructor(
    private readonly registry: ActionRegistry,
    private readonly ids: IdSource,
  ) {}

  /**
   * Reads the item.
   * @param item What the user attached.
   * @param isPrivate Whether it was attached in a private window.
   * @returns Returns it, written down and fenced for the agent.
   */
  public async read(item: AttachedItem, isPrivate: boolean): Promise<AttachmentReading> {
    const noun: string = nouns.get(item.kind) ?? 'item';
    const action: RegisteredAction | undefined =
      isPrivate && item.kind === AttachmentKind.Page
        ? this.registry.internal(privatePageRead)
        : this.registry.get(readActions.get(item.kind) ?? '');
    if (action?.summary.effect !== ActionEffect.Read) {
      throw new AttachmentReadError(`The ${noun} cannot be attached right now.`);
    }
    let output: unknown;
    try {
      output = await action.invoke(this.inputFor(item));
    } catch (error: unknown) {
      throw new AttachmentReadError(`The ${noun} could not be read, so it was not attached.`, { cause: error });
    }
    const text: string = this.stringify(output);
    const isUntrusted: boolean = isUntrustedSource(action.summary);
    return {
      attachment: {
        kind: item.kind,
        title: item.title.trim().slice(0, 200),
        content: isUntrusted ? wrapUntrusted(action.summary.name, text, this.ids.nonce()) : text,
      },
      isUntrusted,
    };
  }

  private inputFor(item: AttachedItem): Readonly<Record<string, unknown>> {
    switch (item.kind) {
      case AttachmentKind.Email:
        return { accountId: item.accountId, messageId: item.id };
      case AttachmentKind.Page:
        return { tabId: item.id };
      case AttachmentKind.Note:
        return { id: item.id };
      case AttachmentKind.Event:
        return item.occurrenceStart === undefined
          ? { eventId: item.id }
          : { eventId: item.id, occurrenceStart: item.occurrenceStart };
      case AttachmentKind.Todo:
        return { todoId: item.id };
    }
  }

  private stringify(output: unknown): string {
    let text: string;
    try {
      text = typeof output === 'string' ? output : output === undefined ? '' : JSON.stringify(output);
    } catch (error: unknown) {
      throw new AttachmentReadError('The item could not be written down for the agent.', { cause: error });
    }
    return text.length > contentLimit ? `${text.slice(0, contentLimit)}… (cut short)` : text;
  }
}
