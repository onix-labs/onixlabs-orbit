import { describe, expect, it } from 'vitest';

import { composeUserAgent } from './compose-user-agent';

describe('composeUserAgent', (): void => {
  it('reads as Chrome followed by Orbit', (): void => {
    expect(
      composeUserAgent({
        chromiumVersion: '140.0.7339.41',
        platform: 'darwin',
        brandName: 'Orbit',
        brandVersion: '0.1.0',
      }),
    ).toBe(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Orbit/0.1.0',
    );
  });
});
