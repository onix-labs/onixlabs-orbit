import { describe, expect, it } from 'vitest';

import { AppCommand } from './app-command';
import type { AppMenuItem } from './app-menu-item';
import { buildAppMenu } from './build-app-menu';

function flatten(items: ReadonlyArray<AppMenuItem>): ReadonlyArray<AppMenuItem> {
  return items.flatMap((item: AppMenuItem): ReadonlyArray<AppMenuItem> => [item, ...flatten(item.submenu ?? [])]);
}

function acceleratorOf(items: ReadonlyArray<AppMenuItem>, command: AppCommand, position?: number): string | undefined {
  return flatten(items).find(
    (item: AppMenuItem): boolean => item.command === command && (position === undefined || item.position === position),
  )?.accelerator;
}

describe('buildAppMenu', (): void => {
  const menu: ReadonlyArray<AppMenuItem> = buildAppMenu('Orbit', 'darwin', true);

  it('binds the browser’s keyboard shortcuts', (): void => {
    expect(acceleratorOf(menu, AppCommand.NewTab)).toBe('CmdOrCtrl+T');
    expect(acceleratorOf(menu, AppCommand.CloseTab)).toBe('CmdOrCtrl+W');
    expect(acceleratorOf(menu, AppCommand.ReopenClosedTab)).toBe('CmdOrCtrl+Shift+T');
    expect(acceleratorOf(menu, AppCommand.FocusAddress)).toBe('CmdOrCtrl+L');
    expect(acceleratorOf(menu, AppCommand.Reload)).toBe('CmdOrCtrl+R');
    expect(acceleratorOf(menu, AppCommand.Back)).toBe('CmdOrCtrl+[');
    expect(acceleratorOf(menu, AppCommand.Forward)).toBe('CmdOrCtrl+]');
    expect(acceleratorOf(menu, AppCommand.Find)).toBe('CmdOrCtrl+F');
    expect(acceleratorOf(menu, AppCommand.ShowTab, 1)).toBe('CmdOrCtrl+1');
    expect(acceleratorOf(menu, AppCommand.ShowTab, 9)).toBe('CmdOrCtrl+9');
  });

  it('starts with the app menu on macOS only', (): void => {
    expect(menu[0]?.label).toBe('Orbit');
    expect(buildAppMenu('Orbit', 'win32', true)[0]?.label).toBe('File');
  });

  it('offers the developer tools only when not packaged', (): void => {
    expect(acceleratorOf(menu, AppCommand.InspectPage)).toBeUndefined();
    expect(acceleratorOf(buildAppMenu('Orbit', 'darwin', false), AppCommand.InspectPage)).toBe('Alt+CmdOrCtrl+I');
  });

  it('uses every accelerator once', (): void => {
    const accelerators: ReadonlyArray<string> = flatten(menu).flatMap((item: AppMenuItem): Array<string> =>
      item.accelerator === undefined ? [] : [item.accelerator],
    );
    expect(new Set(accelerators).size).toBe(accelerators.length);
  });
});
