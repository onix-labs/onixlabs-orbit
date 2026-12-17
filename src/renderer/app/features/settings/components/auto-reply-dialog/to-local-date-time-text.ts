/**
 * An instant as a date-and-time field shows it, on the computer's clock.
 * @param iso The instant, as ISO 8601; none gives an empty field.
 * @returns Returns `YYYY-MM-DDTHH:MM`, or an empty string.
 */
export function toLocalDateTimeText(iso: string | undefined): string {
  const time: number = iso === undefined ? Number.NaN : Date.parse(iso);
  if (Number.isNaN(time)) {
    return '';
  }
  const date: Date = new Date(time);
  const two: (value: number) => string = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}
