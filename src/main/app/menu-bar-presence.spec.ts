import { defaultSettings } from '@shared/models/default-settings';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import { describe, expect, it } from 'vitest';

import { MenuBarPresence, type MenuBarActions, type MenuBarHost, type MenuBarIcon } from './menu-bar-presence';

interface FakeHost extends MenuBarHost {
  /** How many times each icon made so far has been destroyed. */
  readonly destroyed: Array<number>;
  readonly dock: Array<boolean>;
  readonly loginItems: Array<boolean>;
  readonly createdWith: Array<MenuBarActions>;
}

function fakeHost(isMac: boolean): FakeHost {
  const host: FakeHost = {
    isMac,
    destroyed: [],
    dock: [],
    loginItems: [],
    createdWith: [],
    createIcon: (actions: MenuBarActions): MenuBarIcon => {
      const index: number = host.destroyed.push(0) - 1;
      host.createdWith.push(actions);
      return {
        destroy: (): void => {
          host.destroyed[index] = (host.destroyed[index] ?? 0) + 1;
        },
      };
    },
    showInDock: (isShown: boolean): void => {
      host.dock.push(isShown);
    },
    setOpensAtLogin: (opensAtLogin: boolean): void => {
      host.loginItems.push(opensAtLogin);
    },
  };
  return host;
}

const actions: MenuBarActions = {
  openWindow: (): void => undefined,
  quit: (): void => undefined,
};
const keeps: OrbitSettings = { ...defaultSettings, keepsRunningInMenuBar: true };
const doesNotKeep: OrbitSettings = { ...defaultSettings, keepsRunningInMenuBar: false };

describe('MenuBarPresence', () => {
  it('is on by default, and starts at login only when asked', () => {
    expect(defaultSettings.keepsRunningInMenuBar).toBe(true);
    expect(defaultSettings.opensAtLogin).toBe(false);
  });

  it('adds one icon, with the menu actions it was given, however often the settings change', () => {
    const host: FakeHost = fakeHost(true);
    const presence: MenuBarPresence = new MenuBarPresence(host, actions);

    presence.apply(keeps);
    presence.apply({ ...keeps, colorScheme: defaultSettings.colorScheme });

    expect(host.destroyed).toEqual([0]);
    expect(host.createdWith[0]).toBe(actions);
  });

  it('keeps running, out of the Dock, when the last window closes', () => {
    const host: FakeHost = fakeHost(true);
    const presence: MenuBarPresence = new MenuBarPresence(host, actions);
    presence.apply(keeps);

    expect(presence.lastWindowClosed()).toBe(false);
    expect(host.dock).toEqual([false]);

    presence.windowOpened();
    expect(host.dock).toEqual([false, true]);
  });

  it('keeps running on Windows and Linux too while the setting is on', () => {
    const presence: MenuBarPresence = new MenuBarPresence(fakeHost(false), actions);
    presence.apply(keeps);

    expect(presence.lastWindowClosed()).toBe(false);
  });

  it('behaves as before while the setting is off: stays in a Mac Dock, quits elsewhere', () => {
    const mac: FakeHost = fakeHost(true);
    const onMac: MenuBarPresence = new MenuBarPresence(mac, actions);
    onMac.apply(doesNotKeep);
    const onLinux: MenuBarPresence = new MenuBarPresence(fakeHost(false), actions);
    onLinux.apply(doesNotKeep);

    expect(onMac.lastWindowClosed()).toBe(false);
    expect(mac.destroyed).toEqual([]);
    expect(mac.dock).not.toContain(false);
    expect(onLinux.lastWindowClosed()).toBe(true);
  });

  it('removes the icon and comes back to the Dock when the setting is turned off', () => {
    const host: FakeHost = fakeHost(true);
    const presence: MenuBarPresence = new MenuBarPresence(host, actions);
    presence.apply(keeps);
    presence.lastWindowClosed();

    presence.apply(doesNotKeep);

    expect(host.destroyed).toEqual([1]);
    expect(host.dock.at(-1)).toBe(true);
  });

  it('passes the login setting on every time', () => {
    const host: FakeHost = fakeHost(true);
    const presence: MenuBarPresence = new MenuBarPresence(host, actions);

    presence.apply({ ...keeps, opensAtLogin: true });
    presence.apply({ ...keeps, opensAtLogin: false });

    expect(host.loginItems).toEqual([true, false]);
  });

  it('removes the icon as Orbit quits', () => {
    const host: FakeHost = fakeHost(true);
    const presence: MenuBarPresence = new MenuBarPresence(host, actions);
    presence.apply(keeps);

    presence.dispose();
    presence.dispose();

    expect(host.destroyed).toEqual([1]);
  });
});
