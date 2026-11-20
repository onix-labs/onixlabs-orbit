import { signInWindowStateSchema } from '../../browser/sign-in-window-state-schema';
import type { SignInWindowState } from '../../browser/sign-in-window-state';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the address of the page in the asking sign-in window.
 */
export const getSignInWindowStateContract: InvokeContract<EmptyRequest, SignInWindowState> = {
  channel: IpcChannel.SignInWindowGetState,
  request: emptyRequestSchema,
  response: signInWindowStateSchema,
};
