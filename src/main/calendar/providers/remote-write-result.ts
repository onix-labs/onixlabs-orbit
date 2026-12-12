/**
 * The server's id and version for an event it saved.
 */
export interface RemoteWriteResult {
  readonly remoteId: string;
  readonly etag?: string | undefined;
  readonly rawIcs?: string | undefined;
  /** The Teams or Meet link the server made, when one was asked for. */
  readonly onlineMeetingUrl?: string | undefined;
}
