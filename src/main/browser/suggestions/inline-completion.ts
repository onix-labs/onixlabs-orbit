import { isWebUrl } from '../is-web-url';

/**
 * Completes what is being typed in the address bar from addresses the user has been to or kept:
 * typing `git` fills in `github.com`, so Return goes straight there. Only the start of an address
 * completes (its site, until a `/` is typed; then its path), never words with a space.
 * @param typed What was typed.
 * @param urls The addresses to complete from, best first.
 * @returns Returns the field's text filled in (what was typed, as typed, then the rest), and the
 * address it stands for, or `undefined` when nothing completes it.
 */
export function inlineCompletion(
  typed: string,
  urls: ReadonlyArray<string>,
): { readonly text: string; readonly url: string } | undefined {
  if (typed === '' || /\s/.test(typed) || typed.includes('://')) {
    return undefined;
  }
  const needle: string = typed.toLowerCase();
  for (const url of urls) {
    if (!isWebUrl(url)) {
      continue;
    }
    const parsed: URL = new URL(url);
    const host: string = parsed.host.replace(/^www\./, '');
    const shown: string = typed.includes('/') ? `${host}${parsed.pathname}`.replace(/\/$/, '') : host;
    if (shown.toLowerCase().startsWith(needle) && shown.length > typed.length) {
      const text: string = typed + shown.slice(typed.length);
      return {
        text,
        url: typed.includes('/')
          ? `${parsed.protocol}//${parsed.host}${parsed.pathname}`
          : `${parsed.protocol}//${parsed.host}/`,
      };
    }
  }
  return undefined;
}
