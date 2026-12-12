/**
 * Writes a moment as a person in a time zone sees it, for the model: the weekday, the date in words
 * and as an ISO date (so the model can work out "tomorrow" and write dates for actions), the time,
 * and the zone with its offset from UTC. Always in English, like the rest of what the model reads.
 * @param at The moment.
 * @param timeZone An IANA time zone, such as `Europe/London`.
 * @returns Returns, for example, `Saturday 21 November 2026 (2026-11-21), 01:00, Pacific/Auckland (UTC+13:00)`.
 */
export function describeMoment(at: Date, timeZone: string): string {
  const words: ReadonlyMap<string, string> = partsOf(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'longOffset',
    }),
    at,
  );
  const digits: ReadonlyMap<string, string> = partsOf(
    new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }),
    at,
  );
  const offset: string = part(words, 'timeZoneName').replace('GMT', 'UTC');
  return (
    `${part(words, 'weekday')} ${part(words, 'day')} ${part(words, 'month')} ${part(words, 'year')} ` +
    `(${part(digits, 'year')}-${part(digits, 'month')}-${part(digits, 'day')}), ` +
    `${part(words, 'hour')}:${part(words, 'minute')}, ${timeZone} (${offset === 'UTC' ? 'UTC+00:00' : offset})`
  );
}

function part(parts: ReadonlyMap<string, string>, type: string): string {
  return parts.get(type) ?? '';
}

function partsOf(format: Intl.DateTimeFormat, at: Date): ReadonlyMap<string, string> {
  return new Map<string, string>(
    format.formatToParts(at).map((part: Intl.DateTimeFormatPart): [string, string] => [part.type, part.value]),
  );
}
