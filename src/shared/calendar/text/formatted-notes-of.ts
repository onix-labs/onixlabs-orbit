/** Tags that make notes more than text: links, emphasis, lists, headings, quotes and tables. */
const formatting: RegExp = /<(a|b|strong|i|em|u|s|strike|ul|ol|li|h[1-6]|blockquote|table|pre|code|mark)\b/i;

/** The most HTML Orbit keeps for an event's notes. */
export const mostNotesHtml: number = 200_000;

/**
 * The HTML of an event's notes, worth keeping beside their text only when it is formatted: a
 * service that wraps plain text in paragraphs (Outlook does) has nothing to show beyond the text.
 * The HTML is kept as the service sent it; it is made safe only where it is shown.
 * @param html The notes, as HTML.
 * @returns Returns the HTML, or `undefined` when it adds nothing or is too long to keep.
 */
export function formattedNotesOf(html: string | null | undefined): string | undefined {
  if (html === null || html === undefined || html.length > mostNotesHtml || !formatting.test(html)) {
    return undefined;
  }
  return html;
}
