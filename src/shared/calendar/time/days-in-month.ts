/**
 * How many days a month has.
 * @param year The year.
 * @param month The month, from 1 to 12.
 * @returns Returns 28 to 31.
 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
