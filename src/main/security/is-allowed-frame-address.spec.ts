import { describe, expect, it } from 'vitest';

import { isAllowedFrameAddress } from './is-allowed-frame-address';

describe('isAllowedFrameAddress', (): void => {
  const trusted: ReadonlyArray<string> = ['app://orbit'];

  it('lets a frame show its own document or one of Orbit’s pages', (): void => {
    expect(isAllowedFrameAddress('about:srcdoc', trusted)).toBe(true);
    expect(isAllowedFrameAddress('about:blank', trusted)).toBe(true);
    expect(isAllowedFrameAddress('app://orbit/mail', trusted)).toBe(true);
  });

  it('refuses web pages, files and anything that does not parse', (): void => {
    expect(isAllowedFrameAddress('https://evil.example/', trusted)).toBe(false);
    expect(isAllowedFrameAddress('file:///etc/passwd', trusted)).toBe(false);
    expect(isAllowedFrameAddress('javascript:alert(1)', trusted)).toBe(false);
    expect(isAllowedFrameAddress('not an address', trusted)).toBe(false);
  });
});
