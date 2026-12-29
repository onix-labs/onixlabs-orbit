import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppId } from '@shared/dock/dock-app-id';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ActionRegistry } from '../actions/action-registry';
import type { DockAppOpened } from './dock-app-opened';
import type { DockAppSummary } from './dock-app-summary';
import type { DockManager } from './dock-manager';
import type { ListDockAppsInput } from './list-dock-apps-input';

const listInputSchema: ZodType<ListDockAppsInput> = z.strictObject({ includeMuted: z.boolean().optional() });
// Agents read the input's JSON Schema, which a custom check cannot describe, so the id is described
// as a UUID first and then checked as an app id.
const openInputSchema: ZodType<DockAppRequest> = z.strictObject({
  appId: z
    .uuid()
    .describe('The app id, from browser.list-dock-apps.')
    .transform((value: string, context: z.RefinementCtx): DockAppId => {
      if (isDockAppId(value)) {
        return value;
      }
      context.addIssue({ code: 'custom', message: 'Not a docked app id.' });
      return z.NEVER;
    }),
});

/**
 * The dock's actions, offered to every agent as part of the browser.
 */
export class DockActions {
  // Only the dock's state and opening are needed.
  public constructor(private readonly dock: Pick<DockManager, 'state' | 'open'>) {}

  public register(actions: ActionRegistry): void {
    actions.register<ListDockAppsInput, ReadonlyArray<DockAppSummary>>({
      name: 'browser.list-dock-apps',
      part: OrbitPartName.Browser,
      title: 'List docked apps',
      description:
        'Lists the websites the user docked as apps (such as WhatsApp or Notion), in dock order, with each ' +
        "app's id, name, home address and unread count. Muted apps are left out unless includeMuted is true.",
      effect: ActionEffect.Read,
      input: listInputSchema,
      run: async (input: ListDockAppsInput): Promise<ReadonlyArray<DockAppSummary>> =>
        Promise.resolve(
          this.dock.state.apps
            .filter((app: DockAppState): boolean => input.includeMuted === true || !app.isMuted)
            .map((app: DockAppState): DockAppSummary => ({
              id: app.id,
              name: app.name,
              homeUrl: app.homeUrl,
              unreadCount: app.unreadCount,
              isMuted: app.isMuted,
            })),
        ),
    });
    actions.register<DockAppRequest, DockAppOpened>({
      name: 'browser.open-dock-app',
      part: OrbitPartName.Browser,
      title: 'Open a docked app',
      description:
        'Brings a docked app forward in an Orbit window, by its id from browser.list-dock-apps. Answers with ' +
        "the app's id and name.",
      effect: ActionEffect.Change,
      input: openInputSchema,
      run: async (input: DockAppRequest): Promise<DockAppOpened> => {
        await this.dock.open(input.appId);
        const app: DockAppState | undefined = this.dock.state.apps.find(
          (candidate: DockAppState): boolean => candidate.id === input.appId,
        );
        return { id: input.appId, name: app?.name ?? '' };
      },
    });
  }
}
