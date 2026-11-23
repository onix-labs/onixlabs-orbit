import { describe, expect, it } from 'vitest';

import { isGraphUploadUrl } from './is-graph-upload-url';

describe('isGraphUploadUrl', (): void => {
  it('takes Microsoft’s upload hosts over HTTPS', (): void => {
    expect(isGraphUploadUrl('https://outlook.office.com/api/v2.0/Users/x/Messages/y/AttachmentSessions/z')).toBe(true);
    expect(isGraphUploadUrl('https://outlook.office365.com/api/upload')).toBe(true);
  });

  it('refuses plain HTTP, other hosts, look-alikes and credentials', (): void => {
    expect(isGraphUploadUrl('http://outlook.office.com/upload')).toBe(false);
    expect(isGraphUploadUrl('https://outlook.office.com.attacker.example/upload')).toBe(false);
    expect(isGraphUploadUrl('https://user:pass@outlook.office.com/upload')).toBe(false);
    expect(isGraphUploadUrl('https://outlook.office.com:8443/upload')).toBe(false);
    expect(isGraphUploadUrl('not a url')).toBe(false);
  });
});
