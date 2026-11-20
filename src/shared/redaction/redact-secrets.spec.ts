import { describe, expect, it } from 'vitest';

import { redactSecrets } from './redact-secrets';

describe('redactSecrets', (): void => {
  it('hides the credentials in a URL', (): void => {
    expect(redactSecrets('cloning https://matt:hunter22@example.com/repo')).toBe(
      'cloning https://[redacted]@example.com/repo',
    );
  });

  it('hides an API key by its shape', (): void => {
    expect(redactSecrets('key sk-ant-abcdefghijklmnop1234 used')).toBe('key [redacted] used');
  });

  it('hides a bearer token but keeps the label', (): void => {
    expect(redactSecrets('Authorization: Bearer abcdefgh12345678')).toBe('Authorization: Bearer [redacted]');
  });

  it('hides a JSON web token', (): void => {
    expect(redactSecrets('t=eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSMeKKF2QT4')).not.toContain('eyJ');
  });

  it('leaves ordinary text alone', (): void => {
    expect(redactSecrets('Opened tab 3 at https://example.com/')).toBe('Opened tab 3 at https://example.com/');
  });
});
