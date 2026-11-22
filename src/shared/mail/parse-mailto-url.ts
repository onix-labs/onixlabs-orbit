import type { MailtoDraft } from './mailto-draft';

/** A subject is one header line; RFC 5322 caps a line at 998 characters. */
const maximumSubjectLength: number = 998;
/** A link has no business carrying more than a short note; this keeps a hostile one from flooding compose. */
const maximumBodyLength: number = 20_000;
const maximumAddressLength: number = 4_000;

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    // A stray `%` that is not an escape: keep the text as written.
    return value;
  }
}

function joinAddresses(...lists: ReadonlyArray<string>): string {
  return lists
    .map((list: string): string => list.trim())
    .filter((list: string): boolean => list !== '')
    .join(', ')
    .replace(/[\r\n]+/g, ' ')
    .slice(0, maximumAddressLength);
}

/**
 * Reads a `mailto:` link (RFC 6068): its addresses and its `to`, `cc`, `bcc`, `subject` and `body`
 * fields. Every other field (`from`, `in-reply-to` and the like) is ignored, so a link can never
 * set who a message is from or which headers it carries; a subject keeps to one line.
 * @param url The link.
 * @returns Returns what to start the compose window with, or `undefined` when it isn't a mailto link.
 */
export function parseMailtoUrl(url: string): MailtoDraft | undefined {
  if (!/^mailto:/i.test(url)) {
    return undefined;
  }
  const rest: string = url.slice('mailto:'.length);
  const queryAt: number = rest.indexOf('?');
  const path: string = queryAt === -1 ? rest : rest.slice(0, queryAt);
  const query: string = queryAt === -1 ? '' : rest.slice(queryAt + 1);
  const fields: Map<string, Array<string>> = new Map<string, Array<string>>();
  for (const pair of query.split('&')) {
    const equalsAt: number = pair.indexOf('=');
    if (equalsAt <= 0) {
      continue;
    }
    const name: string = decode(pair.slice(0, equalsAt)).toLowerCase();
    fields.set(name, [...(fields.get(name) ?? []), decode(pair.slice(equalsAt + 1))]);
  }
  return {
    to: joinAddresses(decode(path), ...(fields.get('to') ?? [])),
    cc: joinAddresses(...(fields.get('cc') ?? [])),
    bcc: joinAddresses(...(fields.get('bcc') ?? [])),
    subject: (fields.get('subject')?.[0] ?? '').replace(/[\r\n]+/g, ' ').slice(0, maximumSubjectLength),
    body: (fields.get('body')?.[0] ?? '').replace(/\r\n/g, '\n').slice(0, maximumBodyLength),
  };
}
