import type { ConnectMailServerRequest } from '../../accounts/connect-mail-server-request';
import { connectMailServerRequestSchema } from '../../accounts/connect-mail-server-request-schema';
import type { SignInResult } from '../../accounts/sign-in-result';
import { signInResultSchema } from '../../accounts/sign-in-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Connects any other mail account (or signs one in again): the main process signs in to its IMAP
 * and SMTP servers before keeping anything. Answers once both have.
 */
export const connectMailServerContract: InvokeContract<ConnectMailServerRequest, SignInResult> = {
  channel: IpcChannel.AccountsConnectMailServer,
  request: connectMailServerRequestSchema,
  response: signInResultSchema,
};
