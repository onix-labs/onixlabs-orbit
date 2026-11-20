import { describe, expect, it } from 'vitest';

import type { BrowserSessionState } from './browser-session-state';
import { readBrowserSession } from './read-browser-session';

describe('readBrowserSession', (): void => {
  it('reads Orbit’s own sessions', (): void => {
    expect(
      readBrowserSession({
        version: 2,
        windows: [
          {
            placement: { x: 10, y: 20, width: 1200, height: 800, isMaximized: false },
            tabs: [{ url: 'https://a.example/', title: 'A', isPinned: true }],
            activeIndex: 0,
          },
        ],
      }),
    ).toEqual({
      version: 2,
      windows: [
        {
          placement: { x: 10, y: 20, width: 1200, height: 800, isMaximized: false },
          tabs: [{ url: 'https://a.example/', title: 'A', isPinned: true }],
          activeIndex: 0,
          lock: undefined,
        },
      ],
    });
  });

  it('upgrades Neo’s version 2 sessions', (): void => {
    const session: BrowserSessionState | undefined = readBrowserSession({
      version: 2,
      windows: [
        {
          bounds: { x: 0, y: 0, width: 900, height: 700, isMaximized: true },
          mode: 'browser',
          browserTabs: [{ url: 'https://b.example/', title: 'B', icon: '' }],
          activeBrowserTab: 0,
          activeDockApp: 0,
        },
      ],
    });
    expect(session?.windows[0]).toMatchObject({
      placement: { width: 900, isMaximized: true },
      tabs: [{ url: 'https://b.example/', title: 'B', isPinned: false }],
    });
  });

  it('reads Neo’s version 1 session as one window', (): void => {
    const session: BrowserSessionState | undefined = readBrowserSession({
      version: 1,
      window: { x: 0, y: 0, width: 900, height: 700, isMaximized: false },
      mode: 'browser',
      browserTabs: [{ url: 'https://c.example/', title: 'C', icon: '' }],
      activeBrowserTab: 0,
      activeDockApp: 0,
    });
    expect(session?.windows).toHaveLength(1);
    expect(session?.windows[0]?.tabs[0]?.url).toBe('https://c.example/');
  });

  it('ignores anything else rather than half-restoring it', (): void => {
    expect(readBrowserSession({ version: 3 })).toBeUndefined();
    expect(readBrowserSession({ version: 2, windows: [{ tabs: 'nope' }] })).toBeUndefined();
    expect(readBrowserSession('garbage')).toBeUndefined();
  });
});
