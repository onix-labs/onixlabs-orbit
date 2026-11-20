import type { RespondRequest } from '../../calendar/requests/respond-request';
import { respondRequestSchema } from '../../calendar/requests/respond-request-schema';
import type { RespondResult } from '../../calendar/requests/respond-result';
import { respondResultSchema } from '../../calendar/requests/respond-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Accepts, tentatively accepts or declines an invitation.
 */
export const calendarRespondContract: InvokeContract<RespondRequest, RespondResult> = {
  channel: IpcChannel.CalendarRespond,
  request: respondRequestSchema,
  response: respondResultSchema,
};
