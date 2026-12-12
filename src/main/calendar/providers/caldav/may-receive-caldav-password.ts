import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';

function defaultPort(url: URL): string {
  return url.port === '' ? (url.protocol === 'https:' ? '443' : '80') : url.port;
}

/**
 * Whether an address may be sent a calendar server's password: only the origin the user gave and
 * those they confirmed, plus HTTPS on the same host when they gave a plain `http:` address. Plain
 * `http:` only when the user insisted, and never with a user name or password in the address.
 * @param settings The server.
 * @param address The address a request is about to go to.
 * @returns Returns `true` when the password may go there.
 */
export function mayReceiveCalDavPassword(settings: CalDavServerSettings, address: string): boolean {
  if (!URL.canParse(address) || !URL.canParse(settings.url)) {
    return false;
  }
  const target: URL = new URL(address);
  const given: URL = new URL(settings.url);
  if (target.username !== '' || target.password !== '') {
    return false;
  }
  if (target.protocol !== 'https:' && !(target.protocol === 'http:' && settings.allowsUnencrypted)) {
    return false;
  }
  if (target.origin === given.origin || settings.trustedOrigins.includes(target.origin)) {
    return true;
  }
  // A server reached over http: that moves the user to https: on itself is only getting safer.
  return (
    given.protocol === 'http:' &&
    target.protocol === 'https:' &&
    target.hostname === given.hostname &&
    defaultPort(target) === '443'
  );
}
