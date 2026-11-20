const namedEntities: ReadonlyMap<string, string> = new Map<string, string>([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' '],
  ['ndash', '–'],
  ['mdash', '—'],
  ['hellip', '…'],
  ['rsquo', '’'],
  ['lsquo', '‘'],
  ['rdquo', '”'],
  ['ldquo', '“'],
  ['copy', '©'],
  ['reg', '®'],
  ['trade', '™'],
  ['pound', '£'],
  ['euro', '€'],
  ['zwnj', ''],
]);

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole: string, entity: string): string => {
    if (entity.startsWith('#')) {
      const code: number =
        entity[1] === 'x' || entity[1] === 'X' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return namedEntities.get(entity.toLowerCase()) ?? whole;
  });
}

/**
 * Turns an HTML body into readable plain text, for search and for agents, in any process (no DOM).
 * Scripts, styles and comments are dropped, block elements become line breaks, and a link keeps
 * its address after its text so a reader can see where it really goes.
 * @param html The HTML.
 * @returns Returns the text.
 */
export function htmlToText(html: string): string {
  const text: string = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|head|title)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(
      /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a\s*>/gi,
      (_whole: string, _quote: string, href: string, inner: string): string => {
        const label: string = inner.replace(/<[^>]*>/g, '').trim();
        return label === '' || label === href ? ` ${href} ` : `${label} (${href})`;
      },
    )
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6]|blockquote|table|section|article|header|footer)\s*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '• ')
    .replace(/<[^>]*>/g, '');
  return decodeEntities(text)
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
