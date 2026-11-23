import type { MessageRef } from '@shared/mail/message-ref';

import { MailOpener } from '../mail/notifications/mail-opener';

/**
 * {@link MailOpener} that keeps what it was asked to open.
 */
export class RecordingMailOpener extends MailOpener {
  public readonly opened: Array<MessageRef | undefined> = [];

  public async open(ref: MessageRef | undefined): Promise<void> {
    this.opened.push(ref);
    return Promise.resolve();
  }
}
