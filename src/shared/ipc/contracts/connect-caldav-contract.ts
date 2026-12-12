import type { ConnectCalDavRequest } from '../../accounts/connect-caldav-request';
import { connectCalDavRequestSchema } from '../../accounts/connect-caldav-request-schema';
import type { ConnectCalDavResult } from '../../accounts/connect-caldav-result';
import { connectCalDavResultSchema } from '../../accounts/connect-caldav-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Connects any other calendar account over CalDAV (or signs one in again): the main process finds
 * its calendars with the password before keeping anything. Answers once the server has.
 */
export const connectCalDavContract: InvokeContract<ConnectCalDavRequest, ConnectCalDavResult> = {
  channel: IpcChannel.AccountsConnectCalDav,
  request: connectCalDavRequestSchema,
  response: connectCalDavResultSchema,
};
