import type { ConnectICloudRequest } from '../../accounts/connect-icloud-request';
import { connectICloudRequestSchema } from '../../accounts/connect-icloud-request-schema';
import type { SignInResult } from '../../accounts/sign-in-result';
import { signInResultSchema } from '../../accounts/sign-in-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Connects an iCloud account (or signs one in again) with an app-specific password, which the main
 * process checks with iCloud before keeping anything. Answers once iCloud has.
 */
export const connectICloudContract: InvokeContract<ConnectICloudRequest, SignInResult> = {
  channel: IpcChannel.AccountsConnectICloud,
  request: connectICloudRequestSchema,
  response: signInResultSchema,
};
