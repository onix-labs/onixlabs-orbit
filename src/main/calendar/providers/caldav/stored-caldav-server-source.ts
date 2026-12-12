import type { Account } from '@shared/accounts/account';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';

import type { CalDavServerSettingsStore } from '../../../accounts/caldav/caldav-server-settings-store';
import type { CalDavServer } from './caldav-server';
import { calDavServerOf } from './caldav-server-of';
import { CalDavServerSource } from './caldav-server-source';

/**
 * The server each calendar-server account was connected with, as kept when it was added.
 */
export class StoredCalDavServerSource extends CalDavServerSource {
  public constructor(private readonly store: CalDavServerSettingsStore) {
    super();
  }

  public async serverFor(account: Account): Promise<CalDavServer | undefined> {
    const settings: CalDavServerSettings | undefined = await this.store.read(account.id);
    return settings === undefined ? undefined : calDavServerOf(settings);
  }
}
