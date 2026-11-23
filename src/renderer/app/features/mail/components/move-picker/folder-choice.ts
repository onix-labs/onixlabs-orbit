import type { MailFolder } from '@shared/mail/mail-folder';

/**
 * One place the move picker offers: a folder with its full path, or the top level of the account.
 */
export interface FolderChoice {
  /** The folder; `undefined` for the top level, when moving a folder. */
  readonly folder: MailFolder | undefined;
  readonly path: string;
}
