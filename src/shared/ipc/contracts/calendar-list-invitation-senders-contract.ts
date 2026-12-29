import * as z from 'zod';

import type { InvitationSender } from '../../calendar/models/invitation-sender';
import { invitationSenderSchema } from '../../calendar/models/invitation-sender-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The mail accounts that can send the invitations of a meeting on one of Orbit's own calendars.
 */
export const calendarListInvitationSendersContract: InvokeContract<EmptyRequest, ReadonlyArray<InvitationSender>> = {
  channel: IpcChannel.CalendarListInvitationSenders,
  request: emptyRequestSchema,
  response: z.array(invitationSenderSchema).max(100),
};
