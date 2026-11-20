import type { AccountRequest } from '../../accounts/account-request';
import { accountRequestSchema } from '../../accounts/account-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes an account and everything Orbit keeps for it.
 */
export const removeAccountContract: InvokeContract<AccountRequest, boolean> = {
  channel: IpcChannel.AccountsRemove,
  request: accountRequestSchema,
  response: doneSchema,
};
