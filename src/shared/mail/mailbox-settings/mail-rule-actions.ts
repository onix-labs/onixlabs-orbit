import type { MailFolderId } from '../mail-folder-id';

/**
 * What a rule does to the mail it matches.
 */
export interface MailRuleActions {
  /** Outlook: move to the folder. Gmail: add the label and skip the inbox. */
  readonly moveToFolderId?: MailFolderId | undefined;
  /** Gmail only: add the label, leaving the mail in the inbox. */
  readonly labelId?: MailFolderId | undefined;
  readonly markRead: boolean;
  /** Gmail only: star it. */
  readonly flag: boolean;
  /** Outlook: move to Deleted Items. Gmail: move to the bin. */
  readonly delete: boolean;
  readonly forwardTo?: string | undefined;
  /** Outlook only: later rules don't run on mail this one matched. */
  readonly stopProcessing: boolean;
}
