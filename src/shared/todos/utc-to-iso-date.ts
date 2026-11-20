/**
 * Writes the UTC day of an instant as `YYYY-MM-DD`.
 * @param instant The instant.
 * @returns Returns the day.
 */
export function utcToIsoDate(instant: Date): string {
  const year: string = String(instant.getUTCFullYear()).padStart(4, '0');
  const month: string = String(instant.getUTCMonth() + 1).padStart(2, '0');
  const day: string = String(instant.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
