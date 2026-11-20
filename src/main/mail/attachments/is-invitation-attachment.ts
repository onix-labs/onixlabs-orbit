import type { MailAttachment } from '@shared/mail/mail-attachment';

/**
 * Whether an attachment is an iCalendar invitation (`text/calendar`, or a `.ics` file).
 * @param attachment The attachment.
 * @returns Returns `true` for an invitation.
 */
export function isInvitationAttachment(attachment: MailAttachment): boolean {
  return (
    attachment.contentType.toLowerCase().startsWith('text/calendar') || attachment.name.toLowerCase().endsWith('.ics')
  );
}
