import type { Account } from '@shared/accounts/account';

import type { CalDavEndpoint } from '../../../accounts/icloud/caldav-endpoint';
import { mayReceiveICloudPassword } from '../../../accounts/icloud/may-receive-icloud-password';
import type { CalDavServer } from './caldav-server';
import { CalDavServerSource } from './caldav-server-source';

/**
 * iCloud, for every iCloud account: its app-specific password goes only to iCloud's own hosts.
 */
export class ICloudServerSource extends CalDavServerSource {
  private readonly server: CalDavServer;

  public constructor(endpoint: CalDavEndpoint) {
    super();
    this.server = {
      url: endpoint.url,
      name: 'iCloud',
      mayReceivePassword: (address: string): boolean => mayReceiveICloudPassword(endpoint, address),
      missingPasswordMessage:
        'iCloud needs a new app-specific password. Choose Sign in for the account in Settings › Accounts.',
      refusedPasswordMessage:
        'iCloud refused the app-specific password. Make a new one at account.apple.com, then choose Sign in for the account in Settings › Accounts.',
    };
  }

  public async serverFor(_account: Account): Promise<CalDavServer> {
    return Promise.resolve(this.server);
  }
}
