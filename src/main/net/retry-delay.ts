/** The longest Orbit waits in place before retrying; a longer `Retry-After` is left to the caller. */
const longestWaitMilliseconds: number = 30_000;

/** Statuses that mean "not processed, try again later": too many requests, and unavailable. */
const retryableStatuses: ReadonlySet<number> = new Set<number>([429, 503]);

/**
 * How long to wait before retrying a throttled request (HTTP 429 or 503, RFC 9110 section 10.2.3),
 * honouring `Retry-After` in seconds or as a date. Without the header the wait doubles from one
 * second.
 * @param status The response's status.
 * @param retryAfter The `Retry-After` header, if any.
 * @param attempt How many retries have been made already (0 for the first).
 * @param now The time now, in milliseconds since the epoch.
 * @returns Returns the wait in milliseconds, or `undefined` when the request should not be retried
 * in place: another status, or the service asked for a longer wait than Orbit holds a request for.
 */
export function retryDelay(
  status: number,
  retryAfter: string | undefined,
  attempt: number,
  now: number,
): number | undefined {
  if (!retryableStatuses.has(status)) {
    return undefined;
  }
  const header: string = retryAfter?.trim() ?? '';
  let wait: number;
  if (/^\d+$/.test(header)) {
    wait = Number.parseInt(header, 10) * 1000;
  } else if (header !== '' && !Number.isNaN(Date.parse(header))) {
    wait = Math.max(0, Date.parse(header) - now);
  } else {
    wait = 1000 * 2 ** attempt;
  }
  return wait > longestWaitMilliseconds ? undefined : wait;
}
