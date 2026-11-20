import { windowsTimeZones } from './windows-time-zones';

/**
 * The Windows name of an IANA time zone, for Microsoft Graph.
 * @param timeZone An IANA time zone.
 * @returns Returns the Windows name, or the IANA name itself when there is no mapping (Graph
 * accepts IANA names too).
 */
export function windowsTimeZoneFor(timeZone: string): string {
  for (const [windows, iana] of windowsTimeZones) {
    if (iana === timeZone && windows !== 'Coordinated Universal Time') {
      return windows;
    }
  }
  return timeZone;
}
