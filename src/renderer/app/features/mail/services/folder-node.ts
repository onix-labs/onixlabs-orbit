import type { MailFolder } from '@shared/mail/mail-folder';

/**
 * A folder placed in its account's tree: how deep it sits, its full path, and whether it has
 * folders inside.
 */
export interface FolderNode {
  readonly folder: MailFolder;
  readonly depth: number;
  /** Its name with its parents', as "Projects / Orbit / Releases". */
  readonly path: string;
  readonly hasChildren: boolean;
}
