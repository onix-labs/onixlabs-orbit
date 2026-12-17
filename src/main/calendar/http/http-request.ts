/**
 * A request to a calendar server.
 */
export interface HttpRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string | undefined;
  /** A binary body (a piece of a file), sent instead of `body`. */
  readonly bytes?: Uint8Array | undefined;
}
