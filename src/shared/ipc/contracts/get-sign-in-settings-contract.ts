import type { SignInSettings } from '../../accounts/sign-in-settings';
import { signInSettingsSchema } from '../../accounts/sign-in-settings-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the app registrations Orbit signs in with.
 */
export const getSignInSettingsContract: InvokeContract<EmptyRequest, SignInSettings> = {
  channel: IpcChannel.AccountsGetSignInSettings,
  request: emptyRequestSchema,
  response: signInSettingsSchema,
};
