import type { AppMenuItem } from './app-menu-item';

/**
 * Every shortcut in a menu, submenus included, so the browser can reserve its own.
 * @param items The menu.
 * @returns Returns the accelerators.
 */
export function collectAccelerators(items: ReadonlyArray<AppMenuItem>): ReadonlyArray<string> {
  return items.flatMap((item: AppMenuItem): ReadonlyArray<string> => [
    ...(item.accelerator === undefined ? [] : [item.accelerator]),
    ...collectAccelerators(item.submenu ?? []),
  ]);
}
