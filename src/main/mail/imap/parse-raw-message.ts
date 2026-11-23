import type { MailAddress } from '@shared/mail/mail-address';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import { parseListUnsubscribe } from '@shared/mail/parse-list-unsubscribe';
import {
  type AddressObject,
  type Attachment,
  type EmailAddress,
  type ParsedMail as Parsed,
  simpleParser,
} from 'mailparser';

import type { ParsedMail } from './parsed-mail';
import type { ParsedPart } from './parsed-part';

/** The most of a body kept; a hostile message can't make the reading pane hold more. */
const maximumBody: number = 8 * 1024 * 1024;
/** The most files read from one message. */
const maximumParts: number = 200;

function addressesOf(field: AddressObject | ReadonlyArray<AddressObject> | undefined): ReadonlyArray<MailAddress> {
  const objects: ReadonlyArray<AddressObject> = field === undefined ? [] : Array.isArray(field) ? field : [field];
  return objects
    .flatMap((object: AddressObject): ReadonlyArray<EmailAddress> => object.value)
    .filter((entry: EmailAddress): boolean => entry.address !== undefined && entry.address !== '')
    .slice(0, 500)
    .map((entry: EmailAddress): MailAddress => ({ name: entry.name, address: entry.address ?? '' }));
}

// A header as it came, unfolded: the parser turns some (List-Unsubscribe) into objects of its own.
function headerText(parsed: Parsed, name: string): string {
  const line: string | undefined = parsed.headerLines.find(
    (header: { readonly key: string; readonly line: string }): boolean => header.key === name,
  )?.line;
  if (line === undefined) {
    return '';
  }
  return line
    .slice(line.indexOf(':') + 1)
    .replace(/\r?\n[ \t]+/g, ' ')
    .trim()
    .slice(0, 8192);
}

/**
 * Reads a raw message (RFC 5322 source) with its character sets, files and pictures. Nothing in it
 * is trusted: a malformed message reads as its text, bodies and files are bounded, and the HTML
 * still goes through the reading pane's safety filter.
 * @param source The source.
 * @returns Returns what Orbit shows of it.
 */
export async function parseRawMessage(source: Uint8Array): Promise<ParsedMail> {
  let parsed: Parsed;
  try {
    parsed = await simpleParser(Buffer.from(source), { skipTextToHtml: true, skipTextLinks: true });
  } catch {
    const text: string = Buffer.from(source).toString('utf8').slice(0, maximumBody);
    return {
      body: { kind: MailBodyKind.Text, content: text },
      cc: [],
      replyTo: [],
      parts: [],
      messageId: undefined,
      references: '',
      text,
      unsubscribe: undefined,
    };
  }
  const html: string | undefined = typeof parsed.html === 'string' ? parsed.html.slice(0, maximumBody) : undefined;
  const text: string = (parsed.text ?? '').slice(0, maximumBody);
  const references: string = Array.isArray(parsed.references) ? parsed.references.join(' ') : (parsed.references ?? '');
  return {
    body: html === undefined ? { kind: MailBodyKind.Text, content: text } : { kind: MailBodyKind.Html, content: html },
    cc: addressesOf(parsed.cc),
    replyTo: addressesOf(parsed.replyTo),
    parts: parsed.attachments.slice(0, maximumParts).map((attachment: Attachment): ParsedPart => ({
      name: (attachment.filename ?? (attachment.contentId === undefined ? 'attachment' : 'picture')).slice(0, 1024),
      contentType: attachment.contentType.slice(0, 256),
      contentId:
        attachment.contentId === undefined ? undefined : attachment.contentId.replace(/^<|>$/g, '').slice(0, 256),
      isInline: attachment.related === true || attachment.contentDisposition === 'inline',
      content: new Uint8Array(attachment.content),
    })),
    messageId: parsed.messageId,
    references: references.slice(0, 8192),
    text,
    unsubscribe: parseListUnsubscribe(
      headerText(parsed, 'list-unsubscribe'),
      headerText(parsed, 'list-unsubscribe-post'),
    ),
  };
}
