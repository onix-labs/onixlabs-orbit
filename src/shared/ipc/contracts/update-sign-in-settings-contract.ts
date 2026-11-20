import type { SignInSettings } from '../../accounts/sign-in-settings';
import { signInSettingsSchema } from '../../accounts/sign-in-settings-schema';
import type { SignInSettingsUpdate } from '../../accounts/sign-in-settings-update';
import { signInSettingsUpdateSchema } from '../../accounts/sign-in-settings-update-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes the app registrations Orbit signs in with.
 */
export const updateSignInSettingsContract: InvokeContract<SignInSettingsUpdate, SignInSettings> = {
  channel: IpcChannel.AccountsUpdateSignInSettings,
  request: signInSettingsUpdateSchema,
  response: signInSettingsSchema,
};
