import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { SidebarMenuItem } from './sidebar-menu-item';

/**
 * The side strip's menu: adding a docked app and the apps' settings, downloads, and Orbit's settings.
 * @param isDownloading Whether a download is running, which the Downloads item says.
 * @returns Returns the menu's entries.
 */
export function buildSidebarMenu(isDownloading: boolean): ReadonlyArray<MenuEntry> {
  return [
    { kind: MenuEntryKind.Item, id: SidebarMenuItem.AddApp, label: 'Add a New App', icon: 'plus' },
    {
      kind: MenuEntryKind.Item,
      id: SidebarMenuItem.AppSettings,
      label: 'App Settings',
      icon: 'adjustments-horizontal',
    },
    { kind: MenuEntryKind.Separator, id: 'apps-end', label: '' },
    {
      kind: MenuEntryKind.Item,
      id: SidebarMenuItem.Downloads,
      label: isDownloading ? 'Downloads (in progress)' : 'Downloads',
      icon: 'download',
    },
    { kind: MenuEntryKind.Separator, id: 'downloads-end', label: '' },
    { kind: MenuEntryKind.Item, id: SidebarMenuItem.Settings, label: 'Settings', icon: 'settings' },
  ];
}
