import type { BookmarkKind } from '@shared/browser/bookmark-kind';

/**
 * One bookmark or folder as it is stored.
 */
export interface BookmarkRow {
  readonly id: string;
  readonly parentId: string | undefined;
  readonly kind: BookmarkKind;
  readonly title: string;
  readonly url: string | undefined;
  readonly position: number;
}
