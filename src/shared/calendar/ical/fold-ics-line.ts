function utf8Length(character: string): number {
  const code: number = character.codePointAt(0) ?? 0;
  if (code < 0x80) {
    return 1;
  }
  if (code < 0x800) {
    return 2;
  }
  return code < 0x10000 ? 3 : 4;
}

/**
 * Folds a content line so no line is longer than 75 octets, as RFC 5545 asks. Breaks fall between
 * characters, never inside a multi-byte one.
 * @param line The unfolded line.
 * @returns Returns the folded line, joined with CRLF and a space.
 */
export function foldIcsLine(line: string): string {
  const chunks: Array<string> = [];
  let current: string = '';
  let currentOctets: number = 0;
  for (const character of line) {
    const octets: number = utf8Length(character);
    // A continuation line starts with a space, which counts towards its 75.
    const limit: number = chunks.length === 0 ? 75 : 74;
    if (currentOctets + octets > limit) {
      chunks.push(current);
      current = '';
      currentOctets = 0;
    }
    current += character;
    currentOctets += octets;
  }
  chunks.push(current);
  return chunks.join('\r\n ');
}
