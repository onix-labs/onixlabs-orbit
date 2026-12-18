import { describe, expect, it } from 'vitest';

import { resolveIconAddress } from './resolve-icon-address';

const site: string = 'https://app.example/inbox/today';

describe('resolveIconAddress', (): void => {
  it('resolves a relative address against its base', (): void => {
    expect(resolveIconAddress('/icon.png', site, site)).toBe('https://app.example/icon.png');
    expect(resolveIconAddress('icons/192.png', 'https://cdn.example/app/manifest.json', site)).toBe(
      'https://cdn.example/app/icons/192.png',
    );
  });

  it('refuses anything but https', (): void => {
    expect(resolveIconAddress('http://app.example/icon.png', site, site)).toBeUndefined();
    expect(resolveIconAddress('data:image/png;base64,AQID', site, site)).toBeUndefined();
    expect(resolveIconAddress('javascript:alert(1)', site, site)).toBeUndefined();
    expect(resolveIconAddress('file:///etc/passwd', site, site)).toBeUndefined();
  });

  it('refuses an address with a user name or password, or too long', (): void => {
    expect(resolveIconAddress('https://user:secret@app.example/icon.png', site, site)).toBeUndefined();
    expect(resolveIconAddress(`/${'a'.repeat(3000)}.png`, site, site)).toBeUndefined();
  });

  it('refuses this computer and the local network for a site on the internet, not for one there', (): void => {
    expect(resolveIconAddress('https://127.0.0.1/icon.png', site, site)).toBeUndefined();
    expect(resolveIconAddress('https://router.local/icon.png', site, site)).toBeUndefined();
    expect(resolveIconAddress('https://169.254.169.254/icon.png', site, site)).toBeUndefined();
    expect(resolveIconAddress('/icon.png', 'https://wiki.internal/', 'https://wiki.internal/')).toBe(
      'https://wiki.internal/icon.png',
    );
  });

  it('refuses what is not an address', (): void => {
    expect(resolveIconAddress('https://', site, site)).toBeUndefined();
    expect(resolveIconAddress('/icon.png', 'not a url', 'not a url')).toBeUndefined();
  });
});
