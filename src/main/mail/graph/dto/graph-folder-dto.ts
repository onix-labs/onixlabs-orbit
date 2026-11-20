/**
 * Graph's `mailFolder`.
 */
export interface GraphFolderDto {
  readonly id: string;
  readonly displayName?: string | null | undefined;
  readonly unreadItemCount?: number | null | undefined;
  readonly totalItemCount?: number | null | undefined;
  readonly childFolderCount?: number | null | undefined;
}
