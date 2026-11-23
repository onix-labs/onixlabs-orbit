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

  it('reads tabs’ back and forward lists, the closed tabs and the closed windows', (): void => {
    const history: unknown = {
      entries: [
        { url: 'https://a.example/', title: 'A' },
        { url: 'https://b.example/', title: 'B' },
      ],
      index: 1,
    };
    const window: unknown = {
      tabs: [{ url: 'https://b.example/', title: 'B', isPinned: false, history }],
      activeIndex: 0,
      closedTabs: [{ url: 'https://c.example/', title: 'C', index: 1, isPinned: false, history }],
    };
    const session: BrowserSessionState | undefined = readBrowserSession({
      version: 2,
      windows: [window],
      closedWindows: [window],
    });
    expect(session?.windows[0]?.tabs[0]?.history).toEqual(history);
    expect(session?.windows[0]?.closedTabs?.[0]?.url).toBe('https://c.example/');
    expect(session?.closedWindows?.[0]?.tabs[0]?.url).toBe('https://b.example/');
  });

  it('keeps only web pages from a back and forward list, and drops one that makes no sense', (): void => {
    const session: BrowserSessionState | undefined = readBrowserSession({
      version: 2,
      windows: [
        {
          tabs: [
            {
              url: 'https://a.example/',
              title: 'A',
              history: {
                entries: [
                  { url: 'file:///etc/passwd', title: 'x' },
                  { url: 'https://a.example/', title: 'A' },
                ],
                index: 1,
              },
            },
            { url: 'https://b.example/', title: 'B', history: { entries: 'nope', index: 0 } },
          ],
          activeIndex: 0,
          closedTabs: 'nope',
        },
      ],
      closedWindows: [{ tabs: 'nope' }],
    });
    expect(session?.windows[0]?.tabs[0]?.history).toEqual({
      entries: [{ url: 'https://a.example/', title: 'A' }],
      index: 0,
    });
    expect(session?.windows[0]?.tabs[1]?.history).toBeUndefined();
    expect(session?.windows[0]?.closedTabs).toBeUndefined();
    expect(session?.closedWindows).toBeUndefined();
  });

  it('ignores anything else rather than half-restoring it', (): void => {
    expect(readBrowserSession({ version: 3 })).toBeUndefined();
    expect(readBrowserSession({ version: 2, windows: [{ tabs: 'nope' }] })).toBeUndefined();
    expect(readBrowserSession('garbage')).toBeUndefined();
  });
});
