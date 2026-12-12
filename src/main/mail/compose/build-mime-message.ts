import type { MailAddress } from '@shared/mail/mail-address';

import type { MimeMessageInput } from './mime-message-input';
import type { OutgoingAttachment } from './outgoing-attachment';

/** Bytes of text per encoded word: 36 bytes are 48 base64 characters, 60 with `=?UTF-8?B?…?=`. */
const bytesPerWord: number = 36;

/** RFC 5322 section 2.1.1: lines SHOULD be no longer than 78 characters. */
const lineLength: number = 78;

// Header text outside printable ASCII is sent as RFC 2047 encoded words, each at most 75
// characters (section 2) and never splitting a character (section 5), separated by spaces so the
// header can be folded between them.
function encodeWord(text: string): string {
  if (/^[\x20-\x7e]*$/.test(text)) {
    return text;
  }
  const words: Array<string> = [];
  let chunk: string = '';
  for (const character of text) {
    if (Buffer.byteLength(chunk + character, 'utf8') > bytesPerWord) {
      words.push(chunk);
      chunk = '';
    }
    chunk += character;
  }
  words.push(chunk);
  return words.map((word: string): string => `=?UTF-8?B?${Buffer.from(word, 'utf8').toString('base64')}?=`).join(' ');
}

// Folds a header line at its spaces so lines stay within 78 characters where they can (RFC 5322
// section 2.2.3). Folding only puts CRLF before a space that is already there, so unfolding gives
// back the same value.
function fold(line: string): string {
  const lines: Array<string> = [];
  const [name = '', first = '', ...rest] = line.split(' ');
  // The header's name stays on the line with the start of its value.
  let current: string = `${name} ${first}`;
  for (const token of rest) {
    if (current.length + 1 + token.length > lineLength) {
      lines.push(current);
      current = token;
    } else {
      current = `${current} ${token}`;
    }
  }
  lines.push(current);
  return lines.join('\r\n ');
}

function formatAddress(address: MailAddress): string {
  const name: string = address.name.replace(/["\\\r\n]/g, '').trim();
  if (name === '') {
    return address.address;
  }
  const encoded: string = encodeWord(name);
  return encoded === name ? `"${name}" <${address.address}>` : `${encoded} <${address.address}>`;
}

function base64Lines(text: string): string {
  return (
    Buffer.from(text, 'utf8')
      .toString('base64')
      .match(/.{1,76}/g) ?? []
  ).join('\r\n');
}

function oneLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ');
}

function bytesInLines(bytes: Uint8Array): string {
  return (
    Buffer.from(bytes)
      .toString('base64')
      .match(/.{1,76}/g) ?? []
  ).join('\r\n');
}

// A file name as a quoted parameter, and with RFC 2231's `filename*` when it isn't plain ASCII, so
// every mail app shows it as written. Quotes, backslashes and line breaks never reach the header.
function fileNameParameters(name: string): string {
  const plain: string = name.replace(/["\\\r\n]/g, '').replace(/[^\x20-\x7e]/g, '_');
  if (/^[\x20-\x7e]*$/.test(name)) {
    return `filename="${plain}"`;
  }
  const encoded: string = encodeURIComponent(name.replace(/[\r\n]/g, '')).replace(
    /['()*!]/g,
    (character: string): string => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `filename="${plain}"; filename*=UTF-8''${encoded}`;
}

function attachmentPart(attachment: OutgoingAttachment, boundary: string): ReadonlyArray<string> {
  const contentId: string | undefined = attachment.contentId?.replace(/[^\x21-\x7e]|[<>]/g, '');
  return [
    `--${boundary}`,
    `Content-Type: ${attachment.contentType}`,
    contentId === undefined
      ? `Content-Disposition: attachment; ${fileNameParameters(attachment.name)}`
      : `Content-Disposition: inline; ${fileNameParameters(attachment.name)}`,
    ...(contentId === undefined ? [] : [`Content-ID: <${contentId}>`]),
    'Content-Transfer-Encoding: base64',
    '',
    bytesInLines(attachment.bytes),
  ];
}

/**
 * Builds an RFC 5322 message with a plain-text and an HTML part (and an invitation reply, if any),
 * and its files after them. Every header value is kept to one line, so nothing the user typed or
 * named a file can add a header.
 * @param input What goes in.
 * @returns Returns the message, with CRLF line endings.
 */
export function buildMimeMessage(input: MimeMessageInput): string {
  const headers: Array<string> = [
    `From: ${formatAddress(input.from)}`,
    `To: ${input.to.map(formatAddress).join(', ')}`,
  ];
  if (input.cc.length > 0) {
    headers.push(`Cc: ${input.cc.map(formatAddress).join(', ')}`);
  }
  if (input.bcc.length > 0) {
    headers.push(`Bcc: ${input.bcc.map(formatAddress).join(', ')}`);
  }
  if (input.messageId !== undefined) {
    headers.push(`Message-ID: ${oneLine(input.messageId)}`);
  }
  headers.push(
    `Subject: ${encodeWord(oneLine(input.subject))}`,
    `Date: ${input.date.toUTCString()}`,
    'MIME-Version: 1.0',
  );
  if (input.inReplyTo !== undefined) {
    headers.push(`In-Reply-To: ${oneLine(input.inReplyTo)}`);
  }
  if (input.references !== undefined) {
    headers.push(`References: ${oneLine(input.references)}`);
  }
  const files: ReadonlyArray<OutgoingAttachment> = (input.attachments ?? []).filter(
    (attachment: OutgoingAttachment): boolean => attachment.contentId === undefined,
  );
  const pictures: ReadonlyArray<OutgoingAttachment> = (input.attachments ?? []).filter(
    (attachment: OutgoingAttachment): boolean => attachment.contentId !== undefined,
  );
  const mixed: string = `${input.boundary}-mixed`;
  const related: string = `${input.boundary}-related`;
  const alternative: ReadonlyArray<string> = [
    `--${input.boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(input.text),
    `--${input.boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(input.html),
    ...(input.calendarReply === undefined
      ? []
      : [
          `--${input.boundary}`,
          `Content-Type: text/calendar; method=${input.calendarMethod ?? 'REPLY'}; charset="UTF-8"`,
          'Content-Transfer-Encoding: base64',
          '',
          base64Lines(input.calendarReply),
        ]),
    `--${input.boundary}--`,
  ];
  // The text and HTML, with the pictures the HTML shows beside them (RFC 2387), then the files.
  const body: ReadonlyArray<string> =
    pictures.length === 0
      ? alternative
      : [
          `--${related}`,
          `Content-Type: multipart/alternative; boundary="${input.boundary}"`,
          '',
          ...alternative,
          ...pictures.flatMap((picture: OutgoingAttachment): ReadonlyArray<string> => attachmentPart(picture, related)),
          `--${related}--`,
        ];
  const bodyType: string =
    pictures.length === 0
      ? `multipart/alternative; boundary="${input.boundary}"`
      : `multipart/related; type="multipart/alternative"; boundary="${related}"`;
  if (files.length === 0) {
    headers.push(`Content-Type: ${bodyType}`);
    return [...headers.map(fold), '', ...body, ''].join('\r\n');
  }
  headers.push(`Content-Type: multipart/mixed; boundary="${mixed}"`);
  return [
    ...headers.map(fold),
    '',
    `--${mixed}`,
    `Content-Type: ${bodyType}`,
    '',
    ...body,
    ...files.flatMap((attachment: OutgoingAttachment): ReadonlyArray<string> => attachmentPart(attachment, mixed)),
    `--${mixed}--`,
    '',
  ].join('\r\n');
}
