import { describe, expect, it } from 'vitest';

import { normalizeCalDavAddress } from './normalize-caldav-address';

describe('normalizeCalDavAddress', (): void => {
  it('reads an address as typed, assuming HTTPS', (): void => {
    expect(normalizeCalDavAddress(' caldav.fastmail.com ')).toBe('https://caldav.fastmail.com/');
    expect(normalizeCalDavAddress('https://cloud.example.com/remote.php/dav#x')).toBe(
      'https://cloud.example.com/remote.php/dav',
    );
    expect(normalizeCalDavAddress('http://192.168.1.10:5000/')).toBe('http://192.168.1.10:5000/');
  });

  it('refuses what is not a web address, or carries a user name or password', (): void => {
    expect(normalizeCalDavAddress('')).toBeUndefined();
    expect(normalizeCalDavAddress('ftp://cal.example.com/')).toBeUndefined();
    expect(normalizeCalDavAddress('file:///etc/passwd')).toBeUndefined();
    expect(normalizeCalDavAddress('javascript:alert(1)')).toBeUndefined();
    expect(normalizeCalDavAddress('https://ada:secret@cal.example.com/')).toBeUndefined();
    expect(normalizeCalDavAddress('cal example com')).toBeUndefined();
    expect(normalizeCalDavAddress(`https://cal.example.com/${'a'.repeat(3000)}`)).toBeUndefined();
  });
});
