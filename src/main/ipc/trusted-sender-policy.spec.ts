import { describe, expect, it } from 'vitest';

import { TrustedSenderPolicy } from './trusted-sender-policy';

describe('TrustedSenderPolicy', (): void => {
  const policy: TrustedSenderPolicy = new TrustedSenderPolicy(['app://orbit']);

  it('trusts the top frame of an app page', (): void => {
    expect(policy.isTrusted({ senderId: 1, senderUrl: 'app://orbit/browser', isTopFrame: true })).toBe(true);
  });

  it('refuses a frame embedded in an app page', (): void => {
    expect(policy.isTrusted({ senderId: 1, senderUrl: 'app://orbit/browser', isTopFrame: false })).toBe(false);
  });

  it('refuses a web page', (): void => {
    expect(policy.isTrusted({ senderId: 1, senderUrl: 'https://example.com/', isTopFrame: true })).toBe(false);
  });

  it('refuses a look-alike host', (): void => {
    expect(policy.isTrusted({ senderId: 1, senderUrl: 'app://orbit.evil/', isTopFrame: true })).toBe(false);
  });

  it('refuses a sender with no address', (): void => {
    expect(policy.isTrusted({ senderId: 1, senderUrl: undefined, isTopFrame: true })).toBe(false);
  });
});
