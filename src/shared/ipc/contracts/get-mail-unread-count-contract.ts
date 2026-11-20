import { unreadCountSchema } from '../../mail/unread-count-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Counts the unread messages in every account’s inbox.
 */
export const getMailUnreadCountContract: InvokeContract<EmptyRequest, number> = {
  channel: IpcChannel.MailGetUnreadCount,
  request: emptyRequestSchema,
  response: unreadCountSchema,
};
