import type { AccountRequest } from '../../accounts/account-request';
import { accountRequestSchema } from '../../accounts/account-request-schema';
import type { SignInResult } from '../../accounts/sign-in-result';
import { signInResultSchema } from '../../accounts/sign-in-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Signs an account in again after its sign-in lapsed.
 */
export const reconnectAccountContract: InvokeContract<AccountRequest, SignInResult> = {
  channel: IpcChannel.AccountsReconnect,
  request: accountRequestSchema,
  response: signInResultSchema,
};
