import { describe, expect, it } from 'vitest';

import type { ClientHintHeaders } from './client-hint-headers';
import { composeClientHints } from './compose-client-hints';

describe('composeClientHints', (): void => {
  const hints: ClientHintHeaders = composeClientHints({
    chromiumVersion: '140.0.7339.41',
    platform: 'darwin',
    brandName: 'Orbit',
    brandVersion: '0.1.0',
  });

  it('names Chromium and Orbit by their major versions', (): void => {
    expect(hints['Sec-CH-UA']).toBe('"Chromium";v="140", "Orbit";v="0", "Not_A Brand";v="24"');
  });

  it('reports a desktop Mac', (): void => {
    expect(hints['Sec-CH-UA-Mobile']).toBe('?0');
    expect(hints['Sec-CH-UA-Platform']).toBe('"macOS"');
  });
});
