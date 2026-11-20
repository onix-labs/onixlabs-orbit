import type { MailFolderIdBrand } from './mail-folder-id-brand';

/**
 * Identifies a folder (or, for Gmail, a label) within one account, as the provider names it.
 */
export type MailFolderId = string & MailFolderIdBrand;
