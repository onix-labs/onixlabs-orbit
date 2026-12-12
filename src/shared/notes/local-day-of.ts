/**
 * The day a moment falls on by this computer's clock, written as 2026-12-12.
 * @param moment The moment.
 * @returns Returns the day.
 */
export function localDayOf(moment: Date): string {
  const month: string = String(moment.getMonth() + 1).padStart(2, '0');
  const day: string = String(moment.getDate()).padStart(2, '0');
  return `${String(moment.getFullYear())}-${month}-${day}`;
}
