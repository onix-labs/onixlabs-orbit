import type { ConnectedAccount } from '../../accounts/connected-account';
import { connectedAccountsSchema } from '../../accounts/connected-accounts-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the connected accounts.
 */
export const listAccountsContract: InvokeContract<EmptyRequest, ReadonlyArray<ConnectedAccount>> = {
  channel: IpcChannel.AccountsList,
  request: emptyRequestSchema,
  response: connectedAccountsSchema,
};
