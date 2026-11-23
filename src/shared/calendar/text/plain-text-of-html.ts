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
]);
const looksLikeHtml: RegExp = /<\/?[a-z][a-z0-9]*(\s[^>]*)?\/?>/i;

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (whole: string, name: string): string => {
    if (name.startsWith('#')) {
      const code: number = name[1]?.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      // Control characters and lone surrogates are dropped, not decoded.
      return Number.isInteger(code) && code >= 0x20 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
        ? String.fromCodePoint(code)
        : '';
    }
    return namedEntities.get(name.toLowerCase()) ?? whole;
  });
}

function linkText(attributes: string, inner: string): string {
  const href: string | undefined = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
    .exec(attributes)
    ?.slice(1)
    .find((value: string | undefined): boolean => value !== undefined);
  const address: string = decodeEntities(href ?? '').trim();
  const label: string = inner.replace(/<[^>]*>/g, '').trim();
  // Only a web address is worth showing beside its words; anything else (javascript:) is left out.
  if (!/^https?:\/\//i.test(address) || decodeEntities(label) === address) {
    return label;
  }
  return label === '' ? address : `${label} (${address})`;
}

/**
 * Turns the HTML some services keep an event's notes in (Google Calendar does) into plain text:
 * paragraphs, line breaks and list items become lines, a link keeps its web address beside its
 * words, and scripts, styles and every other tag go. Text that isn't HTML is returned as it is.
 * The result is still only text: it is always shown as text, never as markup.
 * @param text The notes, as the service sent them.
 * @returns Returns the plain text.
 */
export function plainTextOfHtml(text: string): string {
  if (!looksLikeHtml.test(text)) {
    return text;
  }
  const plain: string = text
    .replace(/<(script|style|head|title)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')
    .replace(/<!--[\s\S]*?(-->|$)/g, '')
    .replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi, (_: string, attributes: string, inner: string): string =>
      linkText(attributes, inner),
    )
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(/<p\b[^>]*>/gi, '\n')
    .replace(/<\/(p|div|ul|ol|h[1-6]|tr|blockquote)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/<[^>]*$/, '');
  return decodeEntities(plain)
    .split('\n')
    .map((line: string): string => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
