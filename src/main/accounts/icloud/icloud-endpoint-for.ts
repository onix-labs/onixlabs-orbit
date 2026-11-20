import { iCloudCalDavEndpoint } from './icloud-caldav-endpoint';
import type { CalDavEndpoint } from './caldav-endpoint';

/**
 * Where iCloud is for this run of Orbit: iCloud itself, or, for an unpackaged build only, the local
 * stand-in named by `ORBIT_ICLOUD_CALDAV_URL` that the end-to-end tests start. A packaged Orbit
 * ignores the variable, so nothing on a user's computer can point their password elsewhere.
 * @param isPackaged Whether this is the packaged app.
 * @param override The variable's value, if set.
 * @returns Returns the endpoint.
 */
export function iCloudEndpointFor(isPackaged: boolean, override: string | undefined): CalDavEndpoint {
  if (isPackaged || override === undefined || override === '' || !URL.canParse(override)) {
    return iCloudCalDavEndpoint;
  }
  return { url: new URL(override).toString(), isTestServer: true };
}
