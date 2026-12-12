/**
 * A conversation's title from the user's first question: one line, at most 80 characters.
 * @param text The question.
 * @returns Returns the title.
 */
export function toTitle(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 80);
}
