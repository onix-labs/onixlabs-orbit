import type { MailSignature } from '@shared/mail/mail-signature';

import { textToMailMarkdown } from './text-to-mail-markdown';

/**
 * The end of a message a signature makes: a blank line to write above, then the usual `-- `
 * separator and the signature's text.
 * @param signature The account's signature, if it has one.
 * @returns Returns the Markdown, or `''` for none.
 */
export function signatureBlock(signature: MailSignature | undefined): string {
  if (signature === undefined || signature.text.trim() === '') {
    return '';
  }
  // The separator is escaped so it never turns the line above it into a heading.
  return `\n\n\\--\n${textToMailMarkdown(signature.text.trim())}`;
}
