import { describe, expect, it } from 'vitest';

import { AppUserAgent } from './app-user-agent';

describe('AppUserAgent', (): void => {
  it('sends the chosen identity on every site, and follows a new choice', (): void => {
    const userAgent: AppUserAgent = new AppUserAgent('Orbit/1');
    expect(userAgent.userAgentFor('https://web.whatsapp.com/')).toBe('Orbit/1');
    expect(userAgent.userAgentFor('https://accounts.google.com/')).toBe('Orbit/1');
    userAgent.current = 'Safari/18';
    expect(userAgent.userAgentFor('https://web.whatsapp.com/')).toBe('Safari/18');
  });
});
