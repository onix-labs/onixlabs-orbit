import type { OutboxNotice } from '../../mail/outbox-notice';
import { outboxNoticeSchema } from '../../mail/outbox-notice-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that a change made offline couldn't be made, and was put back.
 */
export const mailOutboxRefusedContract: EventContract<OutboxNotice> = {
  channel: IpcChannel.MailOutboxRefused,
  payload: outboxNoticeSchema,
};
