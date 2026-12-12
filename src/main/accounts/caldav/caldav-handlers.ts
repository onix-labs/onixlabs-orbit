import type { ConnectCalDavRequest } from '@shared/accounts/connect-caldav-request';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import { connectCalDavContract } from '@shared/ipc/contracts/connect-caldav-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CalDavAccounts } from './caldav-accounts';

/**
 * Answers connecting a calendar-server account.
 */
export class CalDavHandlers {
  public constructor(private readonly accounts: CalDavAccounts) {}

  public register(registry: IpcRegistry): void {
    registry.handle(connectCalDavContract, async (request: ConnectCalDavRequest): Promise<ConnectCalDavResult> =>
      this.accounts.connect(request),
    );
  }
}
