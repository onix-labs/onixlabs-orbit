import type { AccountRequest } from '@shared/accounts/account-request';
import type { AddAccountRequest } from '@shared/accounts/add-account-request';
import type { ConnectCalDavRequest } from '@shared/accounts/connect-caldav-request';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import type { ConnectICloudRequest } from '@shared/accounts/connect-icloud-request';
import { connectCalDavContract } from '@shared/ipc/contracts/connect-caldav-contract';
import type { ConnectMailServerRequest } from '@shared/accounts/connect-mail-server-request';
import { connectMailServerContract } from '@shared/ipc/contracts/connect-mail-server-contract';
import { guessMailServersContract } from '@shared/ipc/contracts/guess-mail-servers-contract';
import type { GuessMailServersRequest } from '@shared/mail/guess-mail-servers-request';
import type { MailServerGuess } from '@shared/mail/mail-server-guess';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { ConnectedAccountsListener } from '@shared/accounts/connected-accounts-listener';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { SignInSettingsUpdate } from '@shared/accounts/sign-in-settings-update';
import type { AccountsApi } from '@shared/ipc/accounts-api';
import { accountsChangedContract } from '@shared/ipc/contracts/accounts-changed-contract';
import { addAccountContract } from '@shared/ipc/contracts/add-account-contract';
import { connectICloudContract } from '@shared/ipc/contracts/connect-icloud-contract';
import { cancelSignInContract } from '@shared/ipc/contracts/cancel-sign-in-contract';
import { getSignInSettingsContract } from '@shared/ipc/contracts/get-sign-in-settings-contract';
import { listAccountsContract } from '@shared/ipc/contracts/list-accounts-contract';
import { reconnectAccountContract } from '@shared/ipc/contracts/reconnect-account-contract';
import { removeAccountContract } from '@shared/ipc/contracts/remove-account-contract';
import { updateSignInSettingsContract } from '@shared/ipc/contracts/update-sign-in-settings-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the accounts part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createAccountsApi(port: IpcRendererPort): AccountsApi {
  const list: Invoker<undefined, ReadonlyArray<ConnectedAccount>> = createInvoker(port, listAccountsContract);
  const add: Invoker<AddAccountRequest, SignInResult> = createInvoker(port, addAccountContract);
  const reconnect: Invoker<AccountRequest, SignInResult> = createInvoker(port, reconnectAccountContract);
  const connectICloud: Invoker<ConnectICloudRequest, SignInResult> = createInvoker(port, connectICloudContract);
  const connectMailServer: Invoker<ConnectMailServerRequest, SignInResult> = createInvoker(
    port,
    connectMailServerContract,
  );
  const guessMailServers: Invoker<GuessMailServersRequest, MailServerGuess> = createInvoker(
    port,
    guessMailServersContract,
  );
  const connectCalDav: Invoker<ConnectCalDavRequest, ConnectCalDavResult> = createInvoker(port, connectCalDavContract);
  const cancelSignIn: Invoker<undefined, boolean> = createInvoker(port, cancelSignInContract);
  const remove: Invoker<AccountRequest, boolean> = createInvoker(port, removeAccountContract);
  const getSignInSettings: Invoker<undefined, SignInSettings> = createInvoker(port, getSignInSettingsContract);
  const updateSignInSettings: Invoker<SignInSettingsUpdate, SignInSettings> = createInvoker(
    port,
    updateSignInSettingsContract,
  );
  const onChanged: Subscriber<ReadonlyArray<ConnectedAccount>> = createSubscriber(port, accountsChangedContract);
  return {
    list: async (): Promise<ReadonlyArray<ConnectedAccount>> => list(undefined),
    add: async (request: AddAccountRequest): Promise<SignInResult> => add(request),
    reconnect: async (request: AccountRequest): Promise<SignInResult> => reconnect(request),
    connectICloud: async (request: ConnectICloudRequest): Promise<SignInResult> => connectICloud(request),
    connectMailServer: async (request: ConnectMailServerRequest): Promise<SignInResult> => connectMailServer(request),
    guessMailServers: async (request: GuessMailServersRequest): Promise<MailServerGuess> => guessMailServers(request),
    connectCalDav: async (request: ConnectCalDavRequest): Promise<ConnectCalDavResult> => connectCalDav(request),
    cancelSignIn: async (): Promise<boolean> => cancelSignIn(undefined),
    remove: async (request: AccountRequest): Promise<boolean> => remove(request),
    getSignInSettings: async (): Promise<SignInSettings> => getSignInSettings(undefined),
    updateSignInSettings: async (update: SignInSettingsUpdate): Promise<SignInSettings> => updateSignInSettings(update),
    onChanged: (listener: ConnectedAccountsListener): Unsubscribe => onChanged(listener),
  };
}
