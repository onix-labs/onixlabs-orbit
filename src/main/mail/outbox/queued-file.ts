/**
 * A file a queued message carries, kept with it so it survives a quit.
 */
export interface QueuedFile {
  readonly name: string;
  readonly contentType: string;
  readonly base64: string;
  readonly contentId?: string | undefined;
}
