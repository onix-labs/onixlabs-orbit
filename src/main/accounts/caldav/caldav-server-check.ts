import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';

/**
 * Finds an account's calendars once, to tell whether its server and password work before anything
 * is kept.
 */
export abstract class CalDavServerCheck {
  /**
   * @param settings The server.
   * @param password The password.
   * @returns Returns how many calendars with events the server has.
   * @throws CalendarAuthError when the server refuses the password; CalDavUntrustedAddressError when
   * it sends Orbit somewhere the password may not go; CalendarHttpError, CalendarNetworkError or
   * XmlParseError when it can't be used.
   */
  public abstract check(settings: CalDavServerSettings, password: string): Promise<number>;
}
