import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ActionSummary } from '@shared/actions/action-summary';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { describe, expect, it } from 'vitest';

import { ActionRegistry } from '../actions/action-registry';
import type { RegisteredAction } from '../actions/registered-action';
import { DockActions } from './dock-actions';
import { DockAppIdSource } from './dock-app-id-source';
import type { DockManager } from './dock-manager';

function app(id: DockAppId, name: string, isMuted: boolean): DockAppState {
  return {
    id,
    name,
    homeUrl: 'https://example.com/',
    iconUrl: undefined,
    iconSource: DockIconSource.AppIcon,
    isMuted,
    userAgent: DockUserAgent.Orbit,
    unreadSource: DockUnreadSource.Automatic,
    unreadCount: 2,
    hasUnread: true,
    url: 'https://example.com/',
    title: name,
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
  };
}

describe('DockActions', (): void => {
  const whatsApp: DockAppId = new DockAppIdSource().take();
  const slack: DockAppId = new DockAppIdSource().take();
  const opened: Array<DockAppId> = [];
  // The actions only read the dock's state and open apps.
  const dock: Pick<DockManager, 'state' | 'open'> = {
    state: { apps: [app(whatsApp, 'WhatsApp', false), app(slack, 'Slack', true)], totalUnread: 2 },
    open: async (appId: DockAppId): Promise<void> => {
      opened.push(appId);
      return Promise.resolve();
    },
  };

  function registry(): ActionRegistry {
    const actions: ActionRegistry = new ActionRegistry();
    new DockActions(dock).register(actions);
    return actions;
  }

  function action(name: string): RegisteredAction {
    const found: RegisteredAction | undefined = registry().get(name);
    if (found === undefined) {
      throw new Error(`${name} is not registered.`);
    }
    return found;
  }

  it('registers both actions for the browser with honest effects', (): void => {
    expect(
      registry()
        .list(OrbitPartName.Browser)
        .map((summary: ActionSummary): string => `${summary.name}:${summary.effect}`),
    ).toEqual([`browser.list-dock-apps:${ActionEffect.Read}`, `browser.open-dock-app:${ActionEffect.Change}`]);
  });

  it('lists the apps that are not muted, unless asked for all', async (): Promise<void> => {
    await expect(action('browser.list-dock-apps').invoke({})).resolves.toEqual([
      { id: whatsApp, name: 'WhatsApp', homeUrl: 'https://example.com/', unreadCount: 2, isMuted: false },
    ]);
    await expect(action('browser.list-dock-apps').invoke({ includeMuted: true })).resolves.toHaveLength(2);
  });

  it('opens an app by its id, and refuses an id that is not one', async (): Promise<void> => {
    await expect(action('browser.open-dock-app').invoke({ appId: slack })).resolves.toEqual({
      id: slack,
      name: 'Slack',
    });
    expect(opened).toEqual([slack]);
    await expect(action('browser.open-dock-app').invoke({ appId: 'tab-1' })).rejects.toThrow();
  });
});
