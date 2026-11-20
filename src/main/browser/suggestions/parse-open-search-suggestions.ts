/**
 * Reads the OpenSearch suggestions format search engines answer with: `["words", ["phrase", …]]`.
 * Ported from Neo. Anything else reads as no suggestions.
 * @param body The answer, parsed from JSON.
 * @returns Returns the phrases.
 */
export function parseOpenSearchSuggestions(body: unknown): ReadonlyArray<string> {
  if (!Array.isArray(body)) {
    return [];
  }
  const phrases: unknown = body[1];
  if (!Array.isArray(phrases)) {
    return [];
  }
  return phrases.filter((phrase: unknown): phrase is string => typeof phrase === 'string' && phrase.trim() !== '');
}
