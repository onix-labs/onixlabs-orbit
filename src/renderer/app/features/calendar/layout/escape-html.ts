const entities: ReadonlyMap<string, string> = new Map<string, string>([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
]);

/**
 * Text made safe to place in HTML, as content or a quoted attribute.
 * @param text The text.
 * @returns Returns the escaped text.
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character: string): string => entities.get(character) ?? character);
}
