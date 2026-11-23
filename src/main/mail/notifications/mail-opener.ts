import type { MessageRef } from '@shared/mail/message-ref';

/**
 * Opens a message in Mail in an Orbit window, or Mail itself when there is no message.
 */
export abstract class MailOpener {
  public abstract open(ref: MessageRef | undefined): Promise<void>;
}
