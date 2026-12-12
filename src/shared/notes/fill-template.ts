const placeholder: RegExp = /\{\{\s*(date|today|time)\s*\}\}/gi;

/**
 * Fills in a template's placeholders for the moment a note is made from it, on the computer's own
 * clock: `{{date}}` as 2026-12-12, `{{today}}` as the day written out (Saturday 12 December 2026,
 * in the language given) and `{{time}}` as 14:05. Anything else in braces is left as it is.
 * @param text The template's title or text.
 * @param now The moment.
 * @param locale The language to write the day in; the computer's own when not given.
 * @returns Returns the text filled in.
 */
export function fillTemplate(text: string, now: Date, locale?: string): string {
  const twoDigits: (value: number) => string = (value: number): string => String(value).padStart(2, '0');
  return text.replace(placeholder, (_whole: string, name: string): string => {
    switch (name.toLowerCase()) {
      case 'date':
        return `${String(now.getFullYear())}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
      case 'time':
        return `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`;
      default:
        return new Intl.DateTimeFormat(locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(now);
    }
  });
}
