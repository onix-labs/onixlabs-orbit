import type { MailMessageLink } from './mail-message-link';

const pattern: RegExp =
  /orbit:\/\/mail\/message\?account=([A-Za-z0-9%._~!*'-]{1,600})&message=([A-Za-z0-9%._~!*'-]{1,2000})/;

function decoded(text: string): string | undefined {
  try {
    return decodeURIComponent(text);
  } catch {
    return undefined;
  }
}

/**
 * Finds the first link to a message in Orbit's mail in some text, such as an event's notes.
 * @param text The text.
 * @returns Returns the message it names, or `undefined` when there is none.
 */
export function findMailMessageLink(text: string): MailMessageLink | undefined {
  const match: RegExpExecArray | null = pattern.exec(text);
  const accountId: string | undefined = match?.[1] === undefined ? undefined : decoded(match[1]);
  const messageId: string | undefined = match?.[2] === undefined ? undefined : decoded(match[2]);
  return accountId === undefined || messageId === undefined || accountId === '' || messageId === ''
    ? undefined
    : { accountId, messageId };
}
