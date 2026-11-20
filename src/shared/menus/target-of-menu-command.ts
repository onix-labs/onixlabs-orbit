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
  [MenuCommand.NewMessage]: 'mail',
  // With no window open there is no part showing, so New opens a window, as New Window would.
  [MenuCommand.NewItem]: 'browser',
};

/**
 * Where a menu command goes. The window navigates there; the main process opens a window there when
 * none is open. New Message asks mail to start a message with `compose=new`.
 * @param command The command.
 * @returns Returns the route and query.
 */
export function targetOfMenuCommand(command: MenuCommand): MenuCommandTarget {
  return { path: paths[command], query: command === MenuCommand.NewMessage ? { compose: 'new' } : {} };
}
