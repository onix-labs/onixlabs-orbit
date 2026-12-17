import { describe, expect, it } from 'vitest';

import { isMicrosoftUploadAddress } from './is-microsoft-upload-address';

describe('isMicrosoftUploadAddress', (): void => {
  it('takes https addresses on Microsoft’s mail domains', (): void => {
    expect(
      isMicrosoftUploadAddress('https://outlook.office.com/api/v2.0/Users/x/AttachmentSessions/y?authtoken=z'),
    ).toBe(true);
    expect(isMicrosoftUploadAddress('https://outlook.office365.com/api/upload')).toBe(true);
  });

  it('refuses anywhere else, look-alikes and plain http', (): void => {
    expect(isMicrosoftUploadAddress('https://example.com/upload')).toBe(false);
    expect(isMicrosoftUploadAddress('https://outlook.office.com.example.com/upload')).toBe(false);
    expect(isMicrosoftUploadAddress('https://evil-office.com/upload')).toBe(false);
    expect(isMicrosoftUploadAddress('http://outlook.office.com/upload')).toBe(false);
    expect(isMicrosoftUploadAddress('not an address')).toBe(false);
  });
});
