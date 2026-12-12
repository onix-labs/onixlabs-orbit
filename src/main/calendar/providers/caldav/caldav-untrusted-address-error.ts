import { CalendarHttpError } from '../../http/calendar-http-error';

/**
 * A CalDAV server sent Orbit to an address its password may not go to (another host, or one
 * without encryption), so Orbit stopped before sending anything there.
 */
export class CalDavUntrustedAddressError extends CalendarHttpError {
  /** The address's origin (`https://host:port`). */
  public readonly origin: string;

  public constructor(serverName: string, address: URL, options?: ErrorOptions) {
    super(`Refused to send the ${serverName} password to ${address.host}.`, 0, options);
    this.name = 'CalDavUntrustedAddressError';
    this.origin = address.origin;
  }
}
