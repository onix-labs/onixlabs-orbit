import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { describe, expect, it } from 'vitest';

import type { ClientHintHeaders } from '../browser/client-hint-headers';
import type { UserAgentParts } from '../browser/user-agent-parts';
import { composeDockClientHints } from './compose-dock-client-hints';
import { composeDockUserAgent } from './compose-dock-user-agent';
import { withDockClientHints } from './with-dock-client-hints';

const parts: UserAgentParts = {
  chromiumVersion: '140.0.7339.41',
  platform: 'darwin',
  brandName: 'Orbit',
  brandVersion: '0.1.0',
};

describe('a docked app identity', (): void => {
  it('is Orbit by default', (): void => {
    expect(composeDockUserAgent(DockUserAgent.Orbit, parts)).toMatch(
      /Chrome\/140\.0\.0\.0 Safari\/537\.36 Orbit\/0\.1\.0$/,
    );
    expect(composeDockClientHints(DockUserAgent.Orbit, parts)?.['Sec-CH-UA']).toContain('"Orbit";v="0"');
  });

  it('can be Chrome, with hints that agree', (): void => {
    expect(composeDockUserAgent(DockUserAgent.Chrome, parts)).toMatch(/Chrome\/140\.0\.0\.0 Safari\/537\.36$/);
    expect(composeDockClientHints(DockUserAgent.Chrome, parts)?.['Sec-CH-UA']).toContain('"Google Chrome";v="140"');
  });

  it('can be Safari, which sends no client hints', (): void => {
    expect(composeDockUserAgent(DockUserAgent.Safari, parts)).toContain('Version/18.0 Safari/605.1.15');
    const hints: ClientHintHeaders | undefined = composeDockClientHints(DockUserAgent.Safari, parts);
    expect(hints).toBeUndefined();
    expect(
      withDockClientHints('https://web.whatsapp.com/', { 'sec-ch-ua': '"Chromium"', Accept: '*/*' }, hints),
    ).toEqual({ Accept: '*/*' });
  });
});
