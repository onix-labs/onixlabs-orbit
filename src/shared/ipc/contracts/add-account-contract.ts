import type { AddAccountRequest } from '../../accounts/add-account-request';
import { addAccountRequestSchema } from '../../accounts/add-account-request-schema';
import type { SignInResult } from '../../accounts/sign-in-result';
import { signInResultSchema } from '../../accounts/sign-in-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Connects an account, signing in in the user’s own browser. Answers when signing in ends.
 */
export const addAccountContract: InvokeContract<AddAccountRequest, SignInResult> = {
  channel: IpcChannel.AccountsAdd,
  request: addAccountRequestSchema,
  response: signInResultSchema,
};
