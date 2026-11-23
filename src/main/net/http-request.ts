import type { HttpMethod } from './http-method';

/**
 * One request to a web API.
 */
export interface HttpRequest {
  readonly method: HttpMethod;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string | undefined;
  /** Bytes to send instead of `body`, such as one piece of a file being uploaded. */
  readonly binaryBody?: Uint8Array | undefined;
  /**
   * Hands a redirect back to the caller rather than refusing it, for a caller that checks where
   * each redirect goes before sending its credentials on.
   */
  readonly manualRedirects?: boolean | undefined;
  /** Reads the answer as bytes (`HttpResponse.bytes`) rather than text, for files. */
  readonly asBytes?: boolean | undefined;
  /** Stops the request, as when the user cancels a download. */
  readonly signal?: AbortSignal | undefined;
}
