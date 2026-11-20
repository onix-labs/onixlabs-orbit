const entities: ReadonlyMap<string, string> = new Map<string, string>([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
]);

/**
 * Escapes text for HTML, inside elements and quoted attributes.
 * @param text The text.
 * @returns Returns the escaped text.
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character: string): string => entities.get(character) ?? character);
}
