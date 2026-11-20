/**
 * A note's text without its Markdown: for previews, word counts and search snippets. Code blocks
 * keep their contents; links keep their words; images keep their descriptions.
 * @param body The Markdown source.
 * @returns Returns the text, one line per source line.
 */
export function plainTextOf(body: string): string {
  return body
    .split('\n')
    .filter((line: string): boolean => !/^\s*(`{3,}|~{3,})/.test(line) && !/^\s*([-*_]\s*){3,}$/.test(line))
    .filter((line: string): boolean => !/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line))
    .map((line: string): string =>
      line
        .replace(/^ {0,3}#{1,6}[ \t]+/, '')
        .replace(/^\s*(?:>\s*)+/, '')
        .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, '')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(
          /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g,
          (_match: string, title: string, label: string | undefined): string => label ?? title,
        )
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/(\*\*|__|~~|[*_`])/g, '')
        .replace(/\|/g, ' ')
        .trim(),
    )
    .join('\n');
}
