/**
 * What a folder is for. Providers name their folders differently; the role is what Orbit relies on.
 */
export enum MailFolderRole {
  Inbox = 'inbox',
  Drafts = 'drafts',
  Sent = 'sent',
  Archive = 'archive',
  Junk = 'junk',
  Trash = 'trash',
  /** A folder (or label) the user made. */
  Other = 'other',
}
