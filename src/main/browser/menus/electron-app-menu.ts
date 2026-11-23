import type { MenuCommand } from '@shared/menus/menu-command';
import { Menu, type MenuItemConstructorOptions } from 'electron';

import type { AppCommand } from './app-command';
import type { AppMenuItem } from './app-menu-item';
import type { AppCommandHandler } from './app-command-handler';
import type { MenuCommandHandler } from './menu-command-handler';

/**
 * Installs the application menu built by `buildAppMenu`, sending the browser's commands to one
 * handler and the items other parts added to another. Installing again replaces the menu.
 */
export class ElectronAppMenu {
  public constructor(
    private readonly handler: AppCommandHandler,
    private readonly menuHandler: MenuCommandHandler,
  ) {}

  public install(items: ReadonlyArray<AppMenuItem>): void {
    Menu.setApplicationMenu(Menu.buildFromTemplate(items.map((item: AppMenuItem) => this.toElectron(item))));
  }

  private toElectron(item: AppMenuItem): MenuItemConstructorOptions {
    if (item.isSeparator === true) {
      return { type: 'separator' };
    }
    const options: MenuItemConstructorOptions = {};
    if (item.label !== undefined) {
      options.label = item.label;
    }
    if (item.accelerator !== undefined) {
      options.accelerator = item.accelerator;
    }
    if (item.isHidden === true) {
      options.visible = false;
      options.acceleratorWorksWhenHidden = true;
    }
    if (item.role !== undefined) {
      const role: MenuItemConstructorOptions['role'] = roleOf(item.role);
      if (role !== undefined) {
        options.role = role;
      }
    }
    if (item.submenu !== undefined) {
      options.submenu = item.submenu.map((child: AppMenuItem) => this.toElectron(child));
    }
    const menuCommand: MenuCommand | undefined = item.menuCommand;
    if (menuCommand !== undefined) {
      options.click = (): void => {
        this.menuHandler(menuCommand);
      };
    }
    const command: AppCommand | undefined = item.command;
    if (command !== undefined) {
      const position: number = item.position ?? 0;
      options.click = (): void => {
        this.handler(command, position);
      };
    }
    return options;
  }
}

const roles: ReadonlyArray<NonNullable<MenuItemConstructorOptions['role']>> = [
  'about',
  'services',
  'hide',
  'hideOthers',
  'unhide',
  'quit',
  'undo',
  'redo',
  'cut',
  'copy',
  'paste',
  'pasteAndMatchStyle',
  'selectAll',
  'togglefullscreen',
  'toggleDevTools',
  'windowMenu',
];

function roleOf(name: string): MenuItemConstructorOptions['role'] {
  return roles.find((role: NonNullable<MenuItemConstructorOptions['role']>): boolean => role === name);
}
