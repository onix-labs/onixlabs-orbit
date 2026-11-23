import type { MailtoFields } from './mailto-fields';
import { maximumMailtoLength, parseMailtoUrl } from './parse-mailto-url';

/**
 * Rewrites a `mailto:` link from a web page or a message to hold only what such a link may set: the
 * addresses, `cc=`, `subject=` and `body=`. Blind copies and any other field are gone, so whoever
 * reads the link next can't be made to add a recipient the user didn't choose.
 * @param url The link.
 * @returns Returns the link, or `undefined` when it can't be read or is too long.
 */
export function safeMailtoUrl(url: string): string | undefined {
  const fields: MailtoFields | undefined = parseMailtoUrl(url);
  if (fields === undefined) {
    return undefined;
  }
  const query: string = [
    ['cc', fields.cc],
    ['subject', fields.subject],
    ['body', fields.body],
  ]
    .filter(([, value = '']: ReadonlyArray<string>): boolean => value !== '')
    .map(([name = '', value = '']: ReadonlyArray<string>): string => `${name}=${encode(value)}`)
    .join('&');
  const safe: string = `mailto:${encode(fields.to)}${query === '' ? '' : `?${query}`}`;
  return safe.length > maximumMailtoLength ? undefined : safe;
}

// Addresses read better with their `@` and commas left alone, and neither can end a field.
function encode(value: string): string {
  // A cut-off half of an emoji can't be encoded as it stands.
  return encodeURIComponent(value.replace(/\p{Surrogate}/gu, '\ufffd'))
    .replaceAll('%40', '@')
    .replaceAll('%2C', ',');
}
