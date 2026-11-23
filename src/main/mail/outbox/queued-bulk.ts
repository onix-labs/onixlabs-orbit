import type { BulkMailRequest } from '@shared/mail/bulk-mail-request';

import type { MessageBefore } from './message-before';

/**
 * Something done offline to messages of one account, already shown here, waiting to go.
 */
export interface QueuedBulk {
  readonly request: BulkMailRequest;
  readonly before: ReadonlyArray<MessageBefore>;
}
