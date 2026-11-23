import type { OutgoingMail } from '@shared/mail/outgoing-mail';

import type { QueuedFile } from './queued-file';

/**
 * A message written offline, with its files, waiting to be sent.
 */
export interface QueuedSend {
  readonly mail: OutgoingMail;
  readonly files: ReadonlyArray<QueuedFile>;
}
