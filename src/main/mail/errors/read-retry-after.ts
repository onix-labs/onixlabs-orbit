import type { HttpResponse } from '../../net/http-response';

/**
 * Reads how long a throttled response asks Orbit to wait.
 * @param response The response.
 * @returns Returns the wait in seconds, at least 5 and at most an hour.
 */
export function readRetryAfter(response: HttpResponse): number {
  const header: string | undefined = response.headers.get('retry-after');
  const seconds: number = header === undefined ? Number.NaN : Number.parseInt(header, 10);
  return Number.isFinite(seconds) ? Math.min(3600, Math.max(5, seconds)) : 60;
}
