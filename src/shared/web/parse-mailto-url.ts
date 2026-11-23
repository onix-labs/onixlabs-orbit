import type { MailtoFields } from './mailto-fields';

/** Longer than any real link needs; a longer one is refused rather than cut. */
export const maximumMailtoLength: number = 16_384;
const maximumAddressesLength: number = 2000;
const maximumSubjectLength: number = 500;

// Control characters a header must never carry (a line break would start another header).
const headerControls: RegExp = /[\u0000-\u001f\u007f]/g;
// The body keeps its line breaks and tabs, nothing else of the kind.
const bodyControls: RegExp = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

function decode(text: string): string | undefined {
  try {
    // RFC 6068: `+` is a plain plus (addresses use it); spaces come as `%20`.
    return decodeURIComponent(text);
  } catch {
    return undefined;
  }
}

function joinAddresses(parts: ReadonlyArray<string>): string {
  return parts
    .flatMap((part: string): Array<string> => part.split(','))
    .map((address: string): string => address.replace(headerControls, '').trim())
    .filter((address: string): boolean => address !== '')
    .join(', ')
    .slice(0, maximumAddressesLength);
}

/**
 * Reads a `mailto:` link (RFC 6068) into the fields of a new message: the addresses (from the link
 * and its `to=`), `cc=`, `subject=` and `body=`. `bcc=` and any other header are dropped on purpose,
 * so a page can't hide a recipient or set a header the user can't see. Line breaks are taken out of
 * the addresses and subject.
 * @param url The link.
 * @returns Returns the fields, or `undefined` when it isn't a `mailto:` link or can't be read.
 */
export function parseMailtoUrl(url: string): MailtoFields | undefined {
  if (url.length > maximumMailtoLength || !/^mailto:/i.test(url)) {
    return undefined;
  }
  const rest: string = url.slice('mailto:'.length).split('#')[0] ?? '';
  const queryAt: number = rest.indexOf('?');
  const path: string | undefined = decode(queryAt === -1 ? rest : rest.slice(0, queryAt));
  if (path === undefined) {
    return undefined;
  }
  const to: Array<string> = [path];
  const cc: Array<string> = [];
  let subject: string = '';
  let body: string = '';
  for (const pair of queryAt === -1 ? [] : rest.slice(queryAt + 1).split('&')) {
    const equalsAt: number = pair.indexOf('=');
    const name: string | undefined = decode(equalsAt === -1 ? pair : pair.slice(0, equalsAt));
    const value: string | undefined = decode(equalsAt === -1 ? '' : pair.slice(equalsAt + 1));
    if (name === undefined || value === undefined) {
      return undefined;
    }
    switch (name.toLowerCase()) {
      case 'to':
        to.push(value);
        break;
      case 'cc':
        cc.push(value);
        break;
      case 'subject':
        subject = value.replace(headerControls, ' ').trim().slice(0, maximumSubjectLength);
        break;
      case 'body':
        body = value.replace(/\r\n?/g, '\n').replace(bodyControls, '');
        break;
      default:
        break;
    }
  }
  return { to: joinAddresses(to), cc: joinAddresses(cc), subject, body };
}
