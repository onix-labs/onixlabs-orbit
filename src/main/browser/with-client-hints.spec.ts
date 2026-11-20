import { describe, expect, it } from 'vitest';

import type { ClientHintHeaders } from './client-hint-headers';
import { withClientHints } from './with-client-hints';

const hints: ClientHintHeaders = {
  'Sec-CH-UA': '"Chromium";v="140", "Orbit";v="0", "Not_A Brand";v="24"',
  'Sec-CH-UA-Mobile': '?0',
  'Sec-CH-UA-Platform': '"macOS"',
};

describe('withClientHints', (): void => {
  it('replaces the hints of a secure request, whatever their case', (): void => {
    const headers: Record<string, string> = withClientHints(
      'https://accounts.google.com/',
      { 'sec-ch-ua': '"Electron";v="45"', Accept: 'text/html' },
      hints,
    );
    expect(headers).toEqual({ Accept: 'text/html', ...hints });
  });

  it('leaves an insecure request alone', (): void => {
    expect(withClientHints('http://example.com/', { Accept: 'text/html' }, hints)).toEqual({ Accept: 'text/html' });
  });
});
