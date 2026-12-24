import { MenuCommand } from '@shared/menus/menu-command';

import type { AppMenuExtension } from './app-menu-extension';
import { AppMenuSection } from './app-menu-section';

/**
 * The shell's own additions to the application menu: Check for Updates, Settings, a Go menu for the parts, and the
 * assistant's panel in View. The parts use Control and a number (⌃1…⌃6 on a Mac), since Command and
 * a number picks a tab.
 */
export const shellMenuExtensions: ReadonlyArray<AppMenuExtension> = [
  { section: AppMenuSection.App, label: 'Check for Updates…', command: MenuCommand.CheckForUpdates },
  { section: AppMenuSection.App, label: 'Settings…', accelerator: 'CmdOrCtrl+,', command: MenuCommand.OpenSettings },
  { section: AppMenuSection.Go, label: 'Browser', accelerator: 'Ctrl+1', command: MenuCommand.GoBrowser },
  { section: AppMenuSection.Go, label: 'Mail', accelerator: 'Ctrl+2', command: MenuCommand.GoMail },
  { section: AppMenuSection.Go, label: 'Calendar', accelerator: 'Ctrl+3', command: MenuCommand.GoCalendar },
  { section: AppMenuSection.Go, label: 'To-dos', accelerator: 'Ctrl+4', command: MenuCommand.GoTodos },
  { section: AppMenuSection.Go, label: 'Notes', accelerator: 'Ctrl+5', command: MenuCommand.GoNotes },
  { section: AppMenuSection.Go, label: 'Assistant', accelerator: 'Ctrl+6', command: MenuCommand.GoAssistant },
  { section: AppMenuSection.Go, label: 'Downloads', accelerator: 'Alt+CmdOrCtrl+L', command: MenuCommand.GoDownloads },
  {
    section: AppMenuSection.View,
    label: 'Show Assistant Panel',
    accelerator: 'Alt+CmdOrCtrl+A',
    command: MenuCommand.ToggleAssistantPanel,
  },
];
