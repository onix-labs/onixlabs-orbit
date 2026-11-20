import { describe, expect, it } from 'vitest';

import { retryDelay } from './retry-delay';

describe('retryDelay', (): void => {
  it('waits as long as Retry-After asks, in seconds or as a date', (): void => {
    expect(retryDelay(429, '3', 0, 0)).toBe(3000);
    expect(retryDelay(503, 'Thu, 01 Jan 1970 00:00:10 GMT', 0, 4000)).toBe(6000);
  });

  it('doubles the wait without a header, and leaves long waits and other statuses to the caller', (): void => {
    expect(retryDelay(429, undefined, 0, 0)).toBe(1000);
    expect(retryDelay(429, undefined, 1, 0)).toBe(2000);
    expect(retryDelay(429, '120', 0, 0)).toBeUndefined();
    expect(retryDelay(500, '1', 0, 0)).toBeUndefined();
  });
});
