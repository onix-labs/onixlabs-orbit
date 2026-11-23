import type { AccountId } from '@shared/accounts/account-id';

import type { OutboxKind } from './outbox-kind';
import type { QueuedBulk } from './queued-bulk';
import type { QueuedSend } from './queued-send';

/**
 * A change waiting in the mail outbox.
 */
export type OutboxEntry =
  | {
      readonly id: number;
      readonly accountId: AccountId;
      readonly kind: OutboxKind.Send;
      readonly payload: QueuedSend;
      readonly attempts: number;
      /** When it may go, in milliseconds, for one held for Undo or sent later. */
      readonly notBefore: number | undefined;
    }
  | {
      readonly id: number;
      readonly accountId: AccountId;
      readonly kind: OutboxKind.Bulk;
      readonly payload: QueuedBulk;
      readonly attempts: number;
      /** When it may go, in milliseconds, for one held for Undo or sent later. */
      readonly notBefore: number | undefined;
    };
