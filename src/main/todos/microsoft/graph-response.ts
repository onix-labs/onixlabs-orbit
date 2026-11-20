/**
 * Microsoft Graph's answer: its status and its JSON body (unchecked; callers check it).
 */
export interface GraphResponse {
  readonly status: number;
  readonly body: unknown;
}
