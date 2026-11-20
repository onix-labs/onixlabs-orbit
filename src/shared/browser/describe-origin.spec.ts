import { describe, expect, it } from 'vitest';

import { describeOrigin } from './describe-origin';

describe('describeOrigin', (): void => {
  it('shows the scheme and host of a sign-in page', (): void => {
    expect(describeOrigin('https://login.microsoftonline.com/common/oauth2?x=1')).toBe(
      'https://login.microsoftonline.com',
    );
  });

  it('never shows credentials in the address', (): void => {
    expect(describeOrigin('https://user:secret@accounts.example.com/')).toBe('https://accounts.example.com');
  });

  it('keeps an unusual port', (): void => {
    expect(describeOrigin('https://auth.example.com:8443/')).toBe('https://auth.example.com:8443');
  });

  it('shows about:blank as it is', (): void => {
    expect(describeOrigin('about:blank')).toBe('about:blank');
  });
});
