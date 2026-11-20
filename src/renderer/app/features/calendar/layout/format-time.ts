const formatters: Map<string, Intl.DateTimeFormat> = new Map<string, Intl.DateTimeFormat>();

/**
 * The time of an instant on the user's wall clock, in their locale's style ("09:30" or "9:30 am").
 * @param instant Milliseconds since the epoch.
 * @param timeZone The user's zone.
 * @returns Returns the time.
 */
export function formatTime(instant: number, timeZone: string): string {
  let formatter: Intl.DateTimeFormat | undefined = formatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone });
    formatters.set(timeZone, formatter);
  }
  return formatter.format(instant);
}
