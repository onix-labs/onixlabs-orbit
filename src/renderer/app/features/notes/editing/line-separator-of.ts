/**
 * The line break a note's editor should use, so the note comes back byte for byte. A note whose
 * every line ends `\r\n` (written on Windows) keeps `\r\n`, including on new lines. Any other note
 * uses `\n`; in a note mixing line endings, a stray `\r` is kept as a character of its line.
 * @param text The note's Markdown.
 * @returns Returns `'\r\n'` or `'\n'`.
 */
export function lineSeparatorOf(text: string): string {
  const crlf: number = (text.match(/\r\n/g) ?? []).length;
  if (crlf === 0) {
    return '\n';
  }
  const lf: number = (text.match(/\n/g) ?? []).length;
  const cr: number = (text.match(/\r/g) ?? []).length;
  return crlf === lf && crlf === cr ? '\r\n' : '\n';
}
