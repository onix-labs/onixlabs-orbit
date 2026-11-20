import type { CalDavEndpoint } from './caldav-endpoint';

/**
 * Whether an address may be sent an iCloud account's app-specific password: only over HTTPS to
 * iCloud's own hosts (`caldav.icloud.com` and the `pNN-caldav.icloud.com` server the account lives
 * on), or, under test, only to the stand-in server's own origin.
 * @param endpoint Where iCloud is for this run.
 * @param address The address a request is about to go to.
 * @returns Returns `true` when the password may go there.
 */
export function mayReceiveICloudPassword(endpoint: CalDavEndpoint, address: string): boolean {
  if (!URL.canParse(address)) {
    return false;
  }
  const target: URL = new URL(address);
  if (endpoint.isTestServer) {
    return target.origin === new URL(endpoint.url).origin;
  }
  const host: string = target.hostname.toLowerCase();
  return (
    target.protocol === 'https:' &&
    (target.port === '' || target.port === '443') &&
    target.username === '' &&
    (host === 'icloud.com' || host.endsWith('.icloud.com'))
  );
}
