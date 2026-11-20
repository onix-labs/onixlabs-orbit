import type { CivilDateTime } from './civil-date-time';

const formatters: Map<string, Intl.DateTimeFormat> = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached: Intl.DateTimeFormat | undefined = formatters.get(timeZone);
  if (cached !== undefined) {
    return cached;
  }
  const formatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });
  formatters.set(timeZone, formatter);
  return formatter;
}

/**
 * What the wall clock shows in a time zone at an instant. Uses `Intl`, so daylight saving rules
 * come from the runtime's time zone database rather than from Orbit.
 * @param instant Milliseconds since the epoch.
 * @param timeZone An IANA time zone.
 * @returns Returns the wall-clock date and time.
 */
export function zonedParts(instant: number, timeZone: string): CivilDateTime {
  const values: Map<string, number> = new Map<string, number>();
  for (const part of formatterFor(timeZone).formatToParts(new Date(instant))) {
    if (part.type !== 'literal') {
      values.set(part.type, Number(part.value));
    }
  }
  return {
    year: values.get('year') ?? 1970,
    month: values.get('month') ?? 1,
    day: values.get('day') ?? 1,
    hour: (values.get('hour') ?? 0) % 24,
    minute: values.get('minute') ?? 0,
    second: values.get('second') ?? 0,
  };
}
