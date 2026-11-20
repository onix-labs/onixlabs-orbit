/**
 * How the cache searches: SQLite's full-text index where the build has FTS5, otherwise `LIKE`.
 */
export enum MailSearchMode {
  FullText = 'full-text',
  Like = 'like',
}
