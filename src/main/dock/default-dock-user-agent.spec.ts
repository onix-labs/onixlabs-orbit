import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { describe, expect, it } from 'vitest';

import { defaultDockUserAgent } from './default-dock-user-agent';

describe('defaultDockUserAgent', (): void => {
  it('gives WhatsApp Chrome’s identity, which it accepts', (): void => {
    expect(defaultDockUserAgent('https://web.whatsapp.com/')).toBe(DockUserAgent.Chrome);
  });

  it('gives other sites Orbit’s own identity', (): void => {
    expect(defaultDockUserAgent('https://app.slack.com/client')).toBe(DockUserAgent.Orbit);
  });

  it('follows wildcard rules', (): void => {
    const rules: ReadonlyArray<UserAgentRule> = [{ host: '*.example.com', preset: UserAgentPreset.Safari }];
    expect(defaultDockUserAgent('https://app.example.com/', rules)).toBe(DockUserAgent.Safari);
    expect(defaultDockUserAgent('https://example.com/', rules)).toBe(DockUserAgent.Safari);
  });

  it('gives an unreadable address Orbit’s identity', (): void => {
    expect(defaultDockUserAgent('not an address')).toBe(DockUserAgent.Orbit);
  });
});
