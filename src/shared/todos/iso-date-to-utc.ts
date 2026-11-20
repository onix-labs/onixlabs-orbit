/**
 * Turns a `YYYY-MM-DD` day into midnight UTC of that day, so day arithmetic never meets a
 * daylight-saving change.
 * @param date The day.
 * @returns Returns the instant.
 */
export function isoDateToUtc(date: string): Date {
  const [year, month, day]: ReadonlyArray<number> = date.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
}
