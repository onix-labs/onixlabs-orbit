/**
 * A web API's answer. Header names are lower case.
 */
export interface HttpResponse {
  readonly status: number;
  readonly headers: ReadonlyMap<string, string>;
  readonly body: string;
  /** The answer's bytes, for a request that asked for them; `body` is then empty. */
  readonly bytes?: Uint8Array | undefined;
}
