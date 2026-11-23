import { describe, expect, it } from 'vitest';

import { isAcceptableIncomingLink } from './is-acceptable-incoming-link';

describe('isAcceptableIncomingLink', (): void => {
  it('opens web addresses from other apps', (): void => {
    expect(isAcceptableIncomingLink('https://example.com/a?b=c#d')).toBe(true);
    expect(isAcceptableIncomingLink('http://intranet.local/')).toBe(true);
  });

  it('refuses files, scripts, other apps’ links and Orbit’s own pages', (): void => {
    for (const url of [
      'file:///etc/passwd',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'view-source:https://example.com/',
      'orbit://new-tab',
      'chrome://settings',
      'zoommtg://zoom.us/join',
      'not a link',
    ]) {
      expect(isAcceptableIncomingLink(url)).toBe(false);
    }
  });

  it('refuses a link with a user name or password in it', (): void => {
    expect(isAcceptableIncomingLink('https://bank.example@evil.example/')).toBe(false);
    expect(isAcceptableIncomingLink('https://user:secret@example.com/')).toBe(false);
  });

  it('refuses a link longer than any real one', (): void => {
    expect(isAcceptableIncomingLink(`https://example.com/${'a'.repeat(10_000)}`)).toBe(false);
  });
});
