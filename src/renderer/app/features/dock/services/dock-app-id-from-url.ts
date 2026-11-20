import type { DockAppId } from '@shared/dock/dock-app-id';
import { isDockAppId } from '@shared/dock/is-dock-app-id';

/**
 * Reads which docked app a route shows: `/apps/<id>` is app mode, anything else is not.
 * @param url The route, as the router reports it.
 * @returns Returns the app's id, or `undefined` outside app mode.
 */
export function dockAppIdFromUrl(url: string): DockAppId | undefined {
  const id: string | undefined = /^\/apps\/([^/?#]+)/.exec(url)?.[1];
  return isDockAppId(id) ? id : undefined;
}
