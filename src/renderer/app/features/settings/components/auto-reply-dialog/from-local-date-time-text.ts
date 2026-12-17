/**
 * What a date-and-time field holds, on the computer's clock, as an instant.
 * @param text `YYYY-MM-DDTHH:MM`, or an empty string.
 * @returns Returns the instant as ISO 8601, or `undefined` when the field is empty or unreadable.
 */
export function fromLocalDateTimeText(text: string): string | undefined {
  const match: RegExpExecArray | null = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(text.trim());
  if (match === null) {
    return undefined;
  }
  const date: Date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
  );
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
