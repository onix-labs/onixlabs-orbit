import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';

import type { CalDavServer } from './caldav-server';
import { mayReceiveCalDavPassword } from './may-receive-caldav-password';

/**
 * The server a calendar account's settings describe, named by its host.
 * @param settings The settings.
 * @returns Returns the server.
 */
export function calDavServerOf(settings: CalDavServerSettings): CalDavServer {
  const name: string = new URL(settings.url).host;
  return {
    url: settings.url,
    username: settings.username,
    name,
    mayReceivePassword: (address: string): boolean => mayReceiveCalDavPassword(settings, address),
    missingPasswordMessage: `${name} needs the account’s password again. Choose Sign in for the account in Settings › Accounts.`,
    refusedPasswordMessage: `${name} refused the account’s password. If you changed it, or made a new app password, choose Sign in for the account in Settings › Accounts.`,
  };
}
