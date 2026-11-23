import type { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';

import type { ConnectionState } from '../mail/outbox/connection-state';
import type { MailOutboxStore } from '../mail/outbox/mail-outbox-store';
import type { InProcessDatabase } from '../storage/in-process-database';

/**
 * The parts of a {@link MailTestRig} for working offline: the pretend mailbox and its switch, the
 * outbox, and what the user was told.
 */
export interface RigOffline {
  readonly database: InProcessDatabase;
  readonly mailbox: PretendMailbox;
  readonly outbox: MailOutboxStore;
  readonly connection: ConnectionState;
  readonly refused: Array<string>;
  /** Takes the pretend inbox's connection away, or gives it back. */
  readonly setOffline: (isOffline: boolean) => void;
  /** Moves the service's clock on. */
  readonly advance: (milliseconds: number) => void;
}
