import { describe, expect, it } from 'vitest';

import { stripUrlCredentials } from './strip-url-credentials';

describe('stripUrlCredentials', (): void => {
  it('removes the user and password from a URL', (): void => {
    expect(stripUrlCredentials('https://user:token@host/path')).toBe('https://host/path');
  });

  it('returns a URL without credentials unchanged', (): void => {
    expect(stripUrlCredentials('https://host/path')).toBe('https://host/path');
  });
});
