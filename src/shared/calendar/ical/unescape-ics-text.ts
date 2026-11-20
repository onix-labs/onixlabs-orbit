/**
 * Reads a TEXT value back into plain text.
 * @param value The escaped value.
 * @returns Returns the text.
 */
export function unescapeIcsText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_match: string, character: string): string =>
    character === 'n' || character === 'N' ? '\n' : character,
  );
}
