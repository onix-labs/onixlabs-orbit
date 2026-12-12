import { MenuCommand } from '@shared/menus/menu-command';
import { describe, expect, it } from 'vitest';

import { AppMenuExtensions } from '../../menus/app-menu-extensions';
import { AppMenuSection } from '../../menus/app-menu-section';
import { shellMenuExtensions } from '../../menus/shell-menu-extensions';

import { AppCommand } from './app-command';
import type { AppMenuItem } from './app-menu-item';
import { buildAppMenu } from './build-app-menu';
import { collectAccelerators } from './collect-accelerators';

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

  it('makes ⌘N New, which the window turns into something new in its part, and keeps New Window', (): void => {
    const items: ReadonlyArray<AppMenuItem> = flatten(menu);
    expect(items.find((item: AppMenuItem): boolean => item.menuCommand === MenuCommand.NewItem)?.accelerator).toBe(
      'CmdOrCtrl+N',
    );
    expect(items.some((item: AppMenuItem): boolean => item.command === AppCommand.NewWindow)).toBe(true);
    expect(acceleratorOf(menu, AppCommand.NewWindow)).toBeUndefined();
    expect(acceleratorOf(menu, AppCommand.NewPrivateWindow)).toBe('CmdOrCtrl+Shift+N');
  });

  it('saves the page with ⌘S, folds the side panel with ⌃⌘S, and has Safari’s tab shortcuts too', (): void => {
    expect(acceleratorOf(menu, AppCommand.SavePage)).toBe('CmdOrCtrl+S');
    expect(acceleratorOf(menu, AppCommand.ToggleSidePanel)).toBe('Ctrl+Cmd+S');
    expect(acceleratorOf(buildAppMenu('Orbit', 'linux', true), AppCommand.ToggleSidePanel)).toBe('Ctrl+Alt+S');
    const hidden: ReadonlyArray<string | undefined> = flatten(menu)
      .filter((item: AppMenuItem): boolean => item.isHidden === true)
      .map((item: AppMenuItem): string | undefined => item.accelerator);
    expect(hidden).toEqual(['CmdOrCtrl+Shift+]', 'CmdOrCtrl+Shift+[']);
  });

  it('uses the user’s own shortcuts, and none where they took one away', (): void => {
    const changed: ReadonlyArray<AppMenuItem> = buildAppMenu('Orbit', 'darwin', true, new AppMenuExtensions(), {
      'new-tab': 'Alt+CmdOrCtrl+T',
      'show-tab:3': '',
    });
    expect(acceleratorOf(changed, AppCommand.NewTab)).toBe('Alt+CmdOrCtrl+T');
    expect(acceleratorOf(changed, AppCommand.ShowTab, 3)).toBeUndefined();
    expect(acceleratorOf(changed, AppCommand.ShowTab, 4)).toBe('CmdOrCtrl+4');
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

  describe('with the shell’s and mail’s additions', (): void => {
    function extended(platform: string): ReadonlyArray<AppMenuItem> {
      const extensions: AppMenuExtensions = new AppMenuExtensions();
      extensions.reserve(collectAccelerators(buildAppMenu('Orbit', platform, true)));
      for (const extension of shellMenuExtensions) {
        extensions.add(extension);
      }
      extensions.add({
        section: AppMenuSection.File,
        label: 'New Message',
        accelerator: 'Alt+CmdOrCtrl+N',
        command: MenuCommand.NewMessage,
      });
      return buildAppMenu('Orbit', platform, true, extensions);
    }

    it('adds a Go menu, Settings in the app menu, and New Message in File', (): void => {
      const mac: ReadonlyArray<AppMenuItem> = extended('darwin');
      const go: AppMenuItem | undefined = mac.find((item: AppMenuItem): boolean => item.label === 'Go');
      expect(go?.submenu?.map((item: AppMenuItem): string | undefined => item.accelerator)).toEqual([
        'Ctrl+1',
        'Ctrl+2',
        'Ctrl+3',
        'Ctrl+4',
        'Ctrl+5',
        'Ctrl+6',
        'Alt+CmdOrCtrl+L',
      ]);
      expect(
        mac[0]?.submenu?.find((item: AppMenuItem): boolean => item.menuCommand === MenuCommand.OpenSettings),
      ).toBeDefined();
      const file: AppMenuItem | undefined = mac.find((item: AppMenuItem): boolean => item.label === 'File');
      expect(file?.submenu?.some((item: AppMenuItem): boolean => item.menuCommand === MenuCommand.NewMessage)).toBe(
        true,
      );
      const accelerators: ReadonlyArray<string> = collectAccelerators(mac);
      expect(new Set(accelerators).size).toBe(accelerators.length);
    });

    it('puts Show Assistant Panel in View, after the side panel', (): void => {
      const view: AppMenuItem | undefined = extended('darwin').find(
        (item: AppMenuItem): boolean => item.label === 'View',
      );
      const labels: ReadonlyArray<string | undefined> =
        view?.submenu?.map((item: AppMenuItem): string | undefined => item.label) ?? [];
      expect(labels.indexOf('Show Assistant Panel')).toBe(labels.indexOf('Show Side Panel') + 1);
      expect(
        view?.submenu?.find((item: AppMenuItem): boolean => item.menuCommand === MenuCommand.ToggleAssistantPanel)
          ?.accelerator,
      ).toBe('Alt+CmdOrCtrl+A');
    });

    it('puts Settings in the File menu away from macOS', (): void => {
      const file: AppMenuItem | undefined = extended('win32').find(
        (item: AppMenuItem): boolean => item.label === 'File',
      );
      expect(file?.submenu?.some((item: AppMenuItem): boolean => item.menuCommand === MenuCommand.OpenSettings)).toBe(
        true,
      );
    });
  });
});
