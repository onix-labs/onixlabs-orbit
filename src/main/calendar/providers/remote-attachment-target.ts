/**
 * The event on the server a file is added to or removed from: the event itself, or for an
 * occurrence of a series, the series.
 */
export interface RemoteAttachmentTarget {
  readonly remoteId: string;
  /** The target is a whole series, reached from one of its occurrences. */
  readonly isSeries: boolean;
}
