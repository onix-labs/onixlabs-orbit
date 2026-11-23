/**
 * A message's Markdown without the spaces at line ends and the blank lines around it, which the
 * editor drops, so two versions of one message compare equal.
 * @param markdown The Markdown.
 * @returns Returns it normalised.
 */
export function normalizeLines(markdown: string): string {
  return markdown
    .split('\n')
    .map((line: string): string => line.trimEnd())
    .join('\n')
    .trim();
}
