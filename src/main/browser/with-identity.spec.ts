import { describe, expect, it } from 'vitest';

import type { BrowserIdentity } from './identity/browser-identity';
import { withIdentity } from './with-identity';

const identity: BrowserIdentity = {
  userAgent: 'Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36',
  clientHints: { 'Sec-CH-UA': '"Chromium";v="140"', 'Sec-CH-UA-Mobile': '?0', 'Sec-CH-UA-Platform': '"macOS"' },
};

describe('withIdentity', (): void => {
  it('replaces the User-Agent and the client hints, whatever their case', (): void => {
    expect(
      withIdentity(
        'https://web.whatsapp.com/',
        { 'user-agent': 'Electron', 'Content-Type': 'application/json', 'sec-ch-ua': '"Electron"' },
        identity,
      ),
    ).toEqual({ 'Content-Type': 'application/json', 'User-Agent': identity.userAgent, ...identity.clientHints });
  });

  it('takes the client hints away for an identity that sends none', (): void => {
    expect(
      withIdentity(
        'https://legacy.example/',
        { 'Sec-CH-UA': '"Electron"', 'sec-ch-ua-platform': '"macOS"', Accept: '*/*' },
        { userAgent: 'Safari', clientHints: undefined },
      ),
    ).toEqual({ Accept: '*/*', 'User-Agent': 'Safari' });
  });

  it('only sets the User-Agent on an insecure request', (): void => {
    expect(withIdentity('http://example.com/', {}, identity)).toEqual({ 'User-Agent': identity.userAgent });
  });
});
