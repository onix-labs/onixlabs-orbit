/**
 * How the message list is narrowed and ordered on screen, without searching.
 */
export interface ListView {
  readonly isUnreadOnly: boolean;
  readonly isFlaggedOnly: boolean;
  readonly isWithAttachmentsOnly: boolean;
  readonly isOldestFirst: boolean;
}
