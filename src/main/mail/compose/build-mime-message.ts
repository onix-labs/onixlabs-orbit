import type { MailAddress } from '@shared/mail/mail-address';

import type { MimeMessageInput } from './mime-message-input';

// Header text outside printable ASCII is sent as an RFC 2047 encoded word.
function encodeWord(text: string): string {
  return /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${Buffer.from(text, 'utf8').toString('base64')}?=`;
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

/**
 * Builds an RFC 5322 message with a plain-text and an HTML part (and an invitation reply, if any). Every header value is kept to one
 * line, so nothing the user typed can add a header.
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
  headers.push(`Content-Type: multipart/alternative; boundary="${input.boundary}"`);
  return [
    ...headers,
    '',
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
          'Content-Type: text/calendar; method=REPLY; charset="UTF-8"',
          'Content-Transfer-Encoding: base64',
          '',
          base64Lines(input.calendarReply),
        ]),
    `--${input.boundary}--`,
    '',
  ].join('\r\n');
}
