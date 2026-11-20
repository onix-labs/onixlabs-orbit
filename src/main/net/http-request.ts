import type { HttpMethod } from './http-method';

/**
 * One request to a web API.
 */
export interface HttpRequest {
  readonly method: HttpMethod;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string | undefined;
  /**
   * Hands a redirect back to the caller rather than refusing it, for a caller that checks where
   * each redirect goes before sending its credentials on.
   */
  readonly manualRedirects?: boolean | undefined;
}
