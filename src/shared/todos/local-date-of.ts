/**
 * Writes the computer's own calendar day of an instant as `YYYY-MM-DD`.
 * @param instant The instant.
 * @returns Returns the day.
 */
export function localDateOf(instant: Date): string {
  const year: string = String(instant.getFullYear()).padStart(4, '0');
  const month: string = String(instant.getMonth() + 1).padStart(2, '0');
  const day: string = String(instant.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
