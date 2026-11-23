// Characters that could make a page's text pass for Orbit's own: control characters, the ones that
// turn text round or hide it, and line and paragraph separators.
const hidden: RegExp = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

/**
 * Makes text a page gave (a `prompt()` message, a sign-in realm) safe to show in one of Orbit's
 * prompts: one line, no hidden or direction-changing characters, and no longer than it needs to be,
 * so it can't draw a fake prompt of its own inside Orbit's or push Orbit's words out of sight.
 * @param text The page's text.
 * @param maximumLength The most characters to keep.
 * @returns Returns the text, cut with an ellipsis when it was longer.
 */
export function quotePageText(text: string, maximumLength: number): string {
  const line: string = text.replace(hidden, ' ').replace(/\s+/g, ' ').trim();
  const characters: Array<string> = Array.from(line);
  return characters.length <= maximumLength ? line : `${characters.slice(0, maximumLength - 1).join('')}…`;
}
