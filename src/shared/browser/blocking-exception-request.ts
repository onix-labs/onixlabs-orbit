/**
 * A site, by host, that ad and tracker blocking is (or was) off for.
 */
export interface BlockingExceptionRequest {
  readonly host: string;
}
