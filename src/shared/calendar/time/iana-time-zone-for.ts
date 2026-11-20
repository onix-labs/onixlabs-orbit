import { isTimeZone } from './is-time-zone';
import { windowsTimeZones } from './windows-time-zones';

/**
 * Turns a time zone name from an invitation or a provider into an IANA zone: IANA names pass
 * through, Windows names are mapped, and names like `/Europe/London` (an old Lotus habit) lose
 * their slash.
 * @param name The name as written.
 * @returns Returns the IANA zone, or `undefined` when the name means nothing Orbit knows.
 */
export function ianaTimeZoneFor(name: string | undefined): string | undefined {
  if (name === undefined) {
    return undefined;
  }
  const trimmed: string = name.trim().replace(/^\/+/, '');
  if (isTimeZone(trimmed)) {
    return trimmed;
  }
  const mapped: string | undefined = windowsTimeZones.get(trimmed);
  if (mapped !== undefined) {
    return mapped;
  }
  // Some writers use `Europe/London` after a vendor prefix: `/mozilla.org/20050126_1/Europe/London`.
  const tail: string | undefined = /([A-Za-z]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?)$/.exec(trimmed)?.[1];
  return tail !== undefined && isTimeZone(tail) ? tail : undefined;
}
