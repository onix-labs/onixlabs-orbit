import type { MenuCommandTarget } from '@shared/menus/menu-command-target';

import { AppPath } from '../app-path';
import { newItemQuery } from '../shared/parts/new-item-query';

const targets: ReadonlyMap<string, MenuCommandTarget> = new Map<string, MenuCommandTarget>([
  [AppPath.Mail, { path: AppPath.Mail, query: { compose: 'new' } }],
  [AppPath.Calendar, { path: AppPath.Calendar, query: newItemQuery }],
  [AppPath.Todos, { path: AppPath.Todos, query: newItemQuery }],
  [AppPath.Notes, { path: AppPath.Notes, query: newItemQuery }],
]);

/**
 * Where File › New (⌘N) goes from the page at `url`: a new message in mail, and a new event, to-do or
 * note in those parts (each reads `new=1`, as mail reads `compose=new`). Anywhere else (the
 * browser, a docked app, settings) there is nothing to make, so it answers with none and the shell
 * opens a new window, as other browsers do.
 * @param url The router's URL, such as `/calendar?view=week`.
 * @returns Returns the route and query, or none for a new window.
 */
export function newItemTarget(url: string): MenuCommandTarget | undefined {
  const part: string = url.replace(/^\//, '').split(/[/?#]/)[0] ?? '';
  return targets.get(part);
}
