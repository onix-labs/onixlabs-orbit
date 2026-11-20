import { CalendarHttpError } from '../../http/calendar-http-error';

/**
 * Turns what the user pasted into the address Orbit fetches: `webcal://` becomes `https://`, and
 * anything other than HTTPS is refused, because a calendar feed can carry links and invitations.
 * @param text The address.
 * @returns Returns the HTTPS address.
 * @throws CalendarHttpError when it is not a usable address.
 */
export function normalizeSubscriptionUrl(text: string): string {
  let url: URL;
  try {
    url = new URL(text.trim().replace(/^webcals?:\/\//i, 'https://'));
  } catch (error: unknown) {
    throw new CalendarHttpError('That is not a web address.', 0, { cause: error });
  }
  if (url.protocol !== 'https:') {
    throw new CalendarHttpError('Orbit only subscribes to calendars over https or webcal.', 0);
  }
  url.username = '';
  url.password = '';
  return url.toString();
}
