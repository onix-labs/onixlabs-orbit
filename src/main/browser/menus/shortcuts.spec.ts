import type { ShortcutEntry } from '@shared/menus/shortcut-entry';
import { describe, expect, it } from 'vitest';

import type { AppMenuItem } from './app-menu-item';
import { buildAppMenu } from './build-app-menu';
import { listShortcuts, shortcutProblem } from './shortcuts';

const defaults: ReadonlyArray<AppMenuItem> = buildAppMenu('Orbit', 'darwin', true);

describe('listShortcuts', (): void => {
  it('lists each command with its menu, its shortcut now and its default', (): void => {
    const entries: ReadonlyArray<ShortcutEntry> = listShortcuts(defaults, { 'new-tab': 'Alt+Cmd+T', reload: '' });
    expect(entries.find((entry: ShortcutEntry): boolean => entry.id === 'new-tab')).toEqual({
      id: 'new-tab',
      label: 'New Tab',
      menu: 'File',
      accelerator: 'Alt+Cmd+T',
      defaultAccelerator: 'CmdOrCtrl+T',
    });
    expect(entries.find((entry: ShortcutEntry): boolean => entry.id === 'reload')?.accelerator).toBeUndefined();
    expect(entries.find((entry: ShortcutEntry): boolean => entry.id === 'show-tab:2')?.label).toBe('Tab 2');
    // Electron's own items, and second shortcuts, aren't listed.
    expect(entries.some((entry: ShortcutEntry): boolean => entry.label === 'Copy')).toBe(false);
    expect(entries.filter((entry: ShortcutEntry): boolean => entry.id === 'next-tab')).toHaveLength(1);
  });
});

describe('shortcutProblem', (): void => {
  it('refuses a shortcut another command has, naming it', (): void => {
    expect(shortcutProblem('reload', 'Cmd+T', defaults, 'darwin')).toBe('⌘T is already New Tab.');
    expect(shortcutProblem('reload', 'CmdOrCtrl+C', defaults, 'darwin')).toBe('⌘C is already Copy.');
    expect(shortcutProblem('reload', 'Shift+Cmd+]', defaults, 'darwin')).toBe('⇧⌘] is already Next Tab.');
  });

  it('refuses a shortcut that would take over typing, and lets a command keep its own', (): void => {
    expect(shortcutProblem('reload', 'Shift+R', defaults, 'darwin')).toContain('typing');
    expect(shortcutProblem('new-tab', 'CmdOrCtrl+T', defaults, 'darwin')).toBeUndefined();
    expect(shortcutProblem('reload', 'Alt+Cmd+J', defaults, 'darwin')).toBeUndefined();
  });
});
