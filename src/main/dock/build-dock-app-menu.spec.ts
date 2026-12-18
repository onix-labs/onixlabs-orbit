import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { describe, expect, it } from 'vitest';

import { buildDockAppMenu } from './build-dock-app-menu';

function idOf(text: string): DockAppId {
  if (!isDockAppId(text)) {
    throw new Error(`${text} is not an app id.`);
  }
  return text;
}

const app: DockAppState = {
  id: idOf('3f2a9c1e-5b7d-4e8f-9a0b-1c2d3e4f5a6b'),
  name: 'Chat',
  homeUrl: 'https://chat.example/',
  iconUrl: undefined,
  iconSource: DockIconSource.AppIcon,
  isMuted: false,
  userAgent: DockUserAgent.Orbit,
  unreadSource: DockUnreadSource.Automatic,
  unreadCount: 0,
  hasUnread: false,
  url: 'https://chat.example/room/1',
  title: 'Room 1',
  isLoading: false,
  canGoBack: true,
  canGoForward: false,
};

describe('buildDockAppMenu', (): void => {
  it('offers reloading, going home, a browser tab and removing', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildDockAppMenu(app);
    expect(
      menu.filter((entry: MenuEntry): boolean => entry.label !== '').map((entry: MenuEntry): string => entry.id),
    ).toEqual(['reload', 'home', 'open-in-browser', 'remove']);
    expect(menu.at(-1)?.destructive).toBe(true);
  });

  it('offers no way home from the home page', (): void => {
    const home: MenuEntry | undefined = buildDockAppMenu({ ...app, url: app.homeUrl }).find(
      (entry: MenuEntry): boolean => entry.id === 'home',
    );
    expect(home?.disabled).toBe(true);
  });
});
