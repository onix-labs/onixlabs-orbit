import type { MailAttachment } from '@shared/mail/mail-attachment';

/** Kinds of file that are text to read, by name. */
const textNames: RegExp = /\.(txt|text|csv|tsv|log|md|markdown|json|xml|yaml|yml|ics|vcf|eml)$/i;

/**
 * An attachment's content as text to preview, when it is text: named or typed as text, valid UTF-8,
 * and with no control characters but tabs and line breaks (so a program dressed as `.txt` isn't).
 * @param attachment The attachment.
 * @param bytes Its content.
 * @returns Returns the text, or `undefined` when it isn't text.
 */
export function readableText(attachment: MailAttachment, bytes: Uint8Array): string | undefined {
  const isText: boolean = /^text\//i.test(attachment.contentType) || textNames.test(attachment.name);
  if (!isText) {
    return undefined;
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
  return /[\u0000-\u0008\u000b\u000e-\u001f]/.test(text) ? undefined : text;
}
