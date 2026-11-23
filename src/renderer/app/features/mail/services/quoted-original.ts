import { ComposeMode } from '@shared/mail/compose-mode';
import { formatAddressList } from '@shared/mail/format-address-list';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessage } from '@shared/mail/mail-message';

import { htmlToMailMarkdown } from './html-to-mail-markdown';
import { textToMailMarkdown } from './text-to-mail-markdown';

/** A quote longer than this is cut, so a huge message never makes a huge reply. */
const maximumQuoteLength: number = 100_000;

// The original's words as Markdown: its HTML is read in an inert document (nothing in it runs or
// loads) and only the editor's own formatting survives, so no script, style or remote picture.
function originalMarkdown(message: MailMessage): string {
  if (message.body.kind === MailBodyKind.Html) {
    const parsed: Document = new DOMParser().parseFromString(message.body.content, 'text/html');
    return htmlToMailMarkdown(parsed.body).slice(0, maximumQuoteLength);
  }
  return textToMailMarkdown(message.body.content.slice(0, maximumQuoteLength));
}

function senderOf(message: MailMessage): string {
  return message.from.name === '' ? message.from.address : `${message.from.name} <${message.from.address}>`;
}

function dateOf(message: MailMessage): string {
  return new Date(message.receivedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * The original a reply quotes or a forward carries, as the compose window shows it and so exactly
 * as it is sent: "On [date], [name] wrote:" and the original as a quote, or a forward's heading
 * (from, date, subject, to) and the original below it.
 * @param message The message answered or forwarded.
 * @param mode Whether it is a reply or a forward.
 * @returns Returns the Markdown.
 */
export function quotedOriginal(message: MailMessage, mode: ComposeMode): string {
  const body: string = originalMarkdown(message);
  if (mode === ComposeMode.Forward) {
    const heading: string = textToMailMarkdown(
      [
        '---------- Forwarded message ---------',
        `From: ${senderOf(message)}`,
        `Date: ${dateOf(message)}`,
        `Subject: ${message.subject}`,
        `To: ${formatAddressList(message.to)}`,
      ].join('\n'),
    );
    return `${heading}\n\n${body}`;
  }
  const quoted: string = body
    .split('\n')
    .map((line: string): string => (line === '' ? '>' : `> ${line}`))
    .join('\n');
  return `${textToMailMarkdown(`On ${dateOf(message)}, ${senderOf(message)} wrote:`)}\n\n${quoted}`;
}
