import type { MailScheduledStore } from './mail-scheduled-store';
import type { MailSnoozeStore } from './mail-snooze-store';
import type { ConnectionState } from './connection-state';
import type { MailOutboxStore } from './mail-outbox-store';

/**
 * What the mail service needs to work offline: where changes wait, whether the services can be
 * reached, and how to tell the user a waiting change was refused.
 */
export interface MailOutbox {
  readonly store: MailOutboxStore;
  readonly connection: ConnectionState;
  /** Tells the user a change made offline couldn't be made, and was put back. */
  readonly refused: (text: string) => void;
  /** Asks for the outbox and snoozes to be looked at again after a while, in milliseconds. */
  readonly wakeIn?: ((milliseconds: number) => void) | undefined;
  /** Messages a service holds to send later. */
  readonly scheduled?: MailScheduledStore | undefined;
  readonly snoozes?: MailSnoozeStore | undefined;
}
