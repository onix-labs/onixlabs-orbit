import * as z from 'zod';

import type { ActiveAutoReply } from '../../mail/mailbox-settings/active-auto-reply';
import { activeAutoReplySchema } from '../../mail/mailbox-settings/active-auto-reply-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the accounts whose out-of-office reply is answering mail now, for Mail's banner.
 */
export const listActiveMailAutoRepliesContract: InvokeContract<EmptyRequest, ReadonlyArray<ActiveAutoReply>> = {
  channel: IpcChannel.MailListActiveAutoReplies,
  request: emptyRequestSchema,
  response: z.array(activeAutoReplySchema).max(100),
};
