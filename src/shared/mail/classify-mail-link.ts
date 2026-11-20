import { MailLinkKind } from './mail-link-kind';

/**
 * Decides what a link in a message may do. Links are untrusted: only web pages and email addresses
 * are followed, and never one that hides credentials in its address.
 * @param url The link's address.
 * @returns Returns its kind.
 */
export function classifyMailLink(url: string): MailLinkKind {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return MailLinkKind.Blocked;
  }
  if (parsed.protocol === 'mailto:') {
    return MailLinkKind.Mail;
  }
  if (
    (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
    parsed.username === '' &&
    parsed.password === ''
  ) {
    return MailLinkKind.Web;
  }
  return MailLinkKind.Blocked;
}
