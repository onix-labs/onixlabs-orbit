import { MenuCommand } from './menu-command';
import type { MenuCommandTarget } from './menu-command-target';

const paths: Readonly<Record<MenuCommand, string>> = {
  [MenuCommand.GoBrowser]: 'browser',
  [MenuCommand.GoMail]: 'mail',
  [MenuCommand.GoCalendar]: 'calendar',
  [MenuCommand.GoTodos]: 'todos',
  [MenuCommand.GoNotes]: 'notes',
  [MenuCommand.GoAssistant]: 'assistant',
  [MenuCommand.GoDownloads]: 'downloads',
  [MenuCommand.OpenSettings]: 'settings',
  [MenuCommand.CheckForUpdates]: 'settings',
  [MenuCommand.ShowUpdate]: 'settings',
  [MenuCommand.NewMessage]: 'mail',
  // With no window open there is no part showing, so New opens a window, as New Window would.
  [MenuCommand.NewItem]: 'browser',
  // The window opens quick add itself; with no window open, To-dos opens instead.
  [MenuCommand.QuickAddTodo]: 'todos',
  [MenuCommand.TodaysNote]: 'notes',
  // The window shows the panel itself; with no window open, the assistant's page opens instead.
  [MenuCommand.ToggleAssistantPanel]: 'assistant',
  [MenuCommand.ShowBackgroundBudget]: 'assistant/usage',
};

/**
 * Where a menu command goes. The window navigates there; the main process opens a window there when
 * none is open. New Message asks mail to start a message with `compose=new`, filled from `mailto=`
 * when a link gave one. Today's Note asks notes to open the daily note with `today=1`.
 * Check for Updates asks Settings › General to look for one with `updates=check`.
 * @param command The command.
 * @param mailto For New Message, the `mailto:` link to fill it from.
 * @returns Returns the route and query.
 */
export function targetOfMenuCommand(command: MenuCommand, mailto?: string): MenuCommandTarget {
  if (command === MenuCommand.TodaysNote) {
    return { path: paths[command], query: { today: '1' } };
  }
  if (command === MenuCommand.CheckForUpdates) {
    return { path: paths[command], query: { section: 'general', updates: 'check' } };
  }
  if (command === MenuCommand.ShowUpdate) {
    return { path: paths[command], query: { section: 'general' } };
  }
  if (command !== MenuCommand.NewMessage) {
    return { path: paths[command], query: {} };
  }
  return { path: paths[command], query: mailto === undefined ? { compose: 'new' } : { compose: 'new', mailto } };
}
