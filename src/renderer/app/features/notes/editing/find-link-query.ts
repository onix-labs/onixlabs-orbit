import type { LinkQuery } from './link-query';

/**
 * Whether the caret is inside a `[[link` being typed, to suggest notes for it.
 * @param text The text.
 * @param caret The caret's position.
 * @returns Returns the link being typed, or `undefined`.
 */
export function findLinkQuery(text: string, caret: number): LinkQuery | undefined {
  const lineStart: number = text.lastIndexOf('\n', caret - 1) + 1;
  const before: string = text.slice(lineStart, caret);
  const open: number = before.lastIndexOf('[[');
  if (open < 0) {
    return undefined;
  }
  const query: string = before.slice(open + 2);
  if (/[[\]|]/.test(query) || query.length > 100) {
    return undefined;
  }
  return { start: lineStart + open, query };
}
