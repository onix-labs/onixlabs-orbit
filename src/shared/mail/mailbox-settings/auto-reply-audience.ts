/**
 * Who gets an out-of-office reply. Outlook's "people in my organisation" and Gmail's "people in my
 * domain" are both {@link AutoReplyAudience.Organisation}.
 */
export enum AutoReplyAudience {
  Everyone = 'everyone',
  Contacts = 'contacts',
  Organisation = 'organisation',
}
