import { describe, expect, it } from 'vitest';

import { isAllowedBaseUrl } from './is-allowed-base-url';

describe('isAllowedBaseUrl', (): void => {
  it.each(['https://api.openai.com/v1', 'http://127.0.0.1:11434', 'http://localhost:8080/v1'])(
    'allows %s',
    (url: string): void => {
      expect(isAllowedBaseUrl(url)).toBe(true);
    },
  );

  it.each(['http://api.example.com/v1', 'https://user:pass@example.com', 'ftp://example.com', 'not a url', 'https://'])(
    'refuses %s',
    (url: string): void => {
      expect(isAllowedBaseUrl(url)).toBe(false);
    },
  );
});
