import type { HttpResponse } from '../../../net/http-response';

/**
 * A fake service's answer.
 * @param status The status.
 * @param body The body, sent as JSON.
 * @returns Returns the answer.
 */
export function jsonResponse(status: number, body: unknown = {}): HttpResponse {
  return { status, headers: new Map<string, string>(), body: status === 204 ? '' : JSON.stringify(body) };
}
