/**
 * What can be done to many messages at once.
 */
export enum BulkAction {
  Archive = 'archive',
  Delete = 'delete',
  Move = 'move',
  MarkRead = 'mark-read',
  MarkUnread = 'mark-unread',
  Flag = 'flag',
  Unflag = 'unflag',
  Junk = 'junk',
  NotJunk = 'not-junk',
  /** Moved to Junk, and reported to the account's service as phishing where it takes such reports. */
  ReportPhishing = 'report-phishing',
}
