import { describe, expect, it } from 'vitest';

import { describeNetworkFailure } from './describe-network-failure';

describe('describeNetworkFailure', (): void => {
  it('says what went wrong instead of "fetch failed"', (): void => {
    const timeout: Error = new Error('The operation was aborted due to timeout');
    timeout.name = 'TimeoutError';
    expect(describeNetworkFailure('gmail.googleapis.com', timeout)).toEqual([
      'gmail.googleapis.com took too long to answer. Orbit will try again later.',
      true,
    ]);
    const offline: Error = new TypeError('fetch failed', {
      cause: Object.assign(new Error('x'), { code: 'ENOTFOUND' }),
    });
    expect(describeNetworkFailure('graph.microsoft.com', offline)[0]).toBe(
      'Could not find graph.microsoft.com. Check the internet connection.',
    );
  });
});
