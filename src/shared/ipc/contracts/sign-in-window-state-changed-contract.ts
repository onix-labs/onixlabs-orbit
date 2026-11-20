import { signInWindowStateSchema } from '../../browser/sign-in-window-state-schema';
import type { SignInWindowState } from '../../browser/sign-in-window-state';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells a sign-in window that its page moved to another address.
 */
export const signInWindowStateChangedContract: EventContract<SignInWindowState> = {
  channel: IpcChannel.SignInWindowStateChanged,
  payload: signInWindowStateSchema,
};
