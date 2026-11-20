import { describe, expect, it } from 'vitest';

import { PasskeyNotices } from './passkey-notices';

describe('PasskeyNotices', (): void => {
  it('explains once per site', (): void => {
    const notices: PasskeyNotices = new PasskeyNotices();
    expect(notices.shouldExplain('https://login.microsoftonline.com/common')).toBe('login.microsoftonline.com');
    expect(notices.shouldExplain('https://login.microsoftonline.com/other')).toBeUndefined();
    expect(notices.shouldExplain('https://accounts.google.com/')).toBe('accounts.google.com');
  });
});
