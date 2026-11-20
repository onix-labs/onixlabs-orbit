import type { AccountRequest } from '@shared/accounts/account-request';
import type { AddAccountRequest } from '@shared/accounts/add-account-request';
import type { ConnectICloudRequest } from '@shared/accounts/connect-icloud-request';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { SignInSettingsUpdate } from '@shared/accounts/sign-in-settings-update';
import { addAccountContract } from '@shared/ipc/contracts/add-account-contract';
import { connectICloudContract } from '@shared/ipc/contracts/connect-icloud-contract';
import { cancelSignInContract } from '@shared/ipc/contracts/cancel-sign-in-contract';
import { getSignInSettingsContract } from '@shared/ipc/contracts/get-sign-in-settings-contract';
import { listAccountsContract } from '@shared/ipc/contracts/list-accounts-contract';
import { reconnectAccountContract } from '@shared/ipc/contracts/reconnect-account-contract';
import { removeAccountContract } from '@shared/ipc/contracts/remove-account-contract';
import { updateSignInSettingsContract } from '@shared/ipc/contracts/update-sign-in-settings-contract';

import type { IpcRegistry } from '../ipc/ipc-registry';
import type { AccountManager } from './account-manager';
import type { SignInSettingsStore } from './sign-in-settings-store';

/**
 * Answers the accounts requests.
 */
export class AccountsHandlers {
  public constructor(
    private readonly manager: AccountManager,
    private readonly settings: SignInSettingsStore,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listAccountsContract, async (): Promise<ReadonlyArray<ConnectedAccount>> => this.manager.list());
    registry.handle(addAccountContract, async (request: AddAccountRequest): Promise<SignInResult> =>
      this.manager.add(request.provider),
    );
    registry.handle(reconnectAccountContract, async (request: AccountRequest): Promise<SignInResult> =>
      this.manager.reconnect(request.accountId),
    );
    registry.handle(connectICloudContract, async (request: ConnectICloudRequest): Promise<SignInResult> =>
      this.manager.connectICloud(request),
    );
    registry.handle(cancelSignInContract, async (): Promise<boolean> => Promise.resolve(this.manager.cancel()));
    registry.handle(removeAccountContract, async (request: AccountRequest): Promise<boolean> =>
      this.manager.remove(request.accountId),
    );
    registry.handle(getSignInSettingsContract, async (): Promise<SignInSettings> => this.settings.read());
    registry.handle(updateSignInSettingsContract, async (update: SignInSettingsUpdate): Promise<SignInSettings> =>
      this.settings.update(update),
    );
  }
}
