import type { ResolveUnsentRequest } from '../../calendar/requests/resolve-unsent-request';
import { resolveUnsentRequestSchema } from '../../calendar/requests/resolve-unsent-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Settles a change that did not reach the account: try again, discard, or after a clash keep one
 * version.
 */
export const calendarResolveUnsentContract: InvokeContract<ResolveUnsentRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarResolveUnsent,
  request: resolveUnsentRequestSchema,
  response: emptyRequestSchema,
};
