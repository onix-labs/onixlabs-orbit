import { describe, expect, it } from 'vitest';

import { buildContentSecurityPolicy } from './build-content-security-policy';

describe('buildContentSecurityPolicy', (): void => {
  it('only runs scripts from the app itself', (): void => {
    expect(buildContentSecurityPolicy([])).toContain("script-src 'self';");
  });

  it('adds extra connect sources', (): void => {
    expect(buildContentSecurityPolicy(['ws://localhost:4400'])).toContain("connect-src 'self' ws://localhost:4400");
  });
});
