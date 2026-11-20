/**
 * One request to Microsoft Graph.
 */
export interface GraphRequest {
  readonly method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** The full address, always under `https://graph.microsoft.com/`. */
  readonly url: string;
  readonly accessToken: string;
  readonly body?: unknown;
}
