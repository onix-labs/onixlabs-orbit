/**
 * What the storage thread is asked to do.
 */
export enum SqliteRequestKind {
  Query = 'query',
  Transaction = 'transaction',
  Close = 'close',
}
