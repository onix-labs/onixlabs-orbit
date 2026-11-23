/**
 * A row of `mail_folders`, read with camelCase aliases.
 */
export interface FolderRow {
  readonly accountId: string;
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly unreadCount: number;
  readonly totalCount: number;
  readonly parentId: string | null;
}
