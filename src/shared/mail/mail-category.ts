/**
 * Which of the inbox's tabs the service sorted a message into: Outlook's Focused Inbox, or Gmail's
 * categories. Orbit shows what the service worked out; it never sorts mail itself.
 */
export enum MailCategory {
  /** Outlook: what matters to the user. */
  Focused = 'focused',
  /** Outlook: everything else. */
  Other = 'other',
  /** Gmail: mail from people, and what fits no other tab. */
  Primary = 'primary',
  Social = 'social',
  Promotions = 'promotions',
  Updates = 'updates',
  Forums = 'forums',
}
