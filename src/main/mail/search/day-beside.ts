/**
 * The day some days after (or before) another.
 * @param day The day, `YYYY-MM-DD`.
 * @param days How many days after it; fewer than zero for before it.
 * @returns Returns the day, `YYYY-MM-DD`; the same text when it is no real day.
 */
export function dayBeside(day: string, days: number): string {
  const date: Date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return day;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
