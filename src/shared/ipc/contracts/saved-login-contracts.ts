import type { PasswordImportResult } from '../../browser/password-import-result';
import type { PasswordReveal } from '../../browser/password-reveal';
import type { SavedLogin } from '../../browser/saved-login';
import type { SavedLoginChange } from '../../browser/saved-login-change';
import type { SavedLoginRequest } from '../../browser/saved-login-request';
import {
  passwordImportResultSchema,
  passwordRevealSchema,
  savedLoginChangeSchema,
  savedLoginRequestSchema,
  savedLoginsSchema,
} from '../../browser/saved-login-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** Lists the saved sign-ins, for Settings › Browser › Passwords. Never their passwords. */
export const listSavedLoginsContract: InvokeContract<EmptyRequest, ReadonlyArray<SavedLogin>> = {
  channel: IpcChannel.BrowserListSavedLogins,
  request: emptyRequestSchema,
  response: savedLoginsSchema,
};

/** Shows a saved password, once the user proved who they are (Touch ID). */
export const revealSavedLoginContract: InvokeContract<SavedLoginRequest, PasswordReveal> = {
  channel: IpcChannel.BrowserRevealSavedLogin,
  request: savedLoginRequestSchema,
  response: passwordRevealSchema,
};

/** Changes a saved sign-in's username, or its password; answers with every saved sign-in. */
export const changeSavedLoginContract: InvokeContract<SavedLoginChange, ReadonlyArray<SavedLogin>> = {
  channel: IpcChannel.BrowserChangeSavedLogin,
  request: savedLoginChangeSchema,
  response: savedLoginsSchema,
};

/** Deletes a saved sign-in; answers with the rest. */
export const removeSavedLoginContract: InvokeContract<SavedLoginRequest, ReadonlyArray<SavedLogin>> = {
  channel: IpcChannel.BrowserRemoveSavedLogin,
  request: savedLoginRequestSchema,
  response: savedLoginsSchema,
};

/** Asks for a passwords file (Chrome, Safari, 1Password, Bitwarden, Firefox) and imports it. */
export const importPasswordsContract: InvokeContract<EmptyRequest, PasswordImportResult> = {
  channel: IpcChannel.BrowserImportPasswords,
  request: emptyRequestSchema,
  response: passwordImportResultSchema,
};
