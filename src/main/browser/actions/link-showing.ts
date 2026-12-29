import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { webAddressSchema } from '@shared/browser/web-address-schema';
import * as z from 'zod';

import type { ActionDefinition } from '../../actions/action-definition';
import type { ActionRegistry } from '../../actions/action-registry';
import type { UrlInput } from './url-input';

/** Where a link the user opened goes: a tab of an ordinary window, which then shows the browser. */
export abstract class LinkShower {
  /**
   * Opens the link in a new tab and takes its window to the browser, from whatever part it shows.
   * @param url The link, already checked.
   */
  public abstract show(url: string): Promise<void>;
}

/**
 * Opens a link the user clicked in a docked app as a tab, and takes the window from the app to the
 * browser so the page is in front of them. It is internal: Orbit runs it for the user's own click,
 * and no agent can list, see or call it, so an agent opening a tab never pulls the user away from
 * what they are looking at (agents use `browser.open-tab`).
 */
export class LinkShowing {
  public constructor(private readonly shower: LinkShower) {}

  public register(registry: ActionRegistry): void {
    registry.registerInternal(this.showLink());
  }

  private showLink(): ActionDefinition<UrlInput, Record<string, never>> {
    return {
      name: 'browser.show-link',
      part: OrbitPartName.Browser,
      title: 'Show a link in the browser',
      description: 'Opens a link the user clicked in a docked app in a new tab, and shows the browser.',
      effect: ActionEffect.Change,
      input: z.strictObject({ url: webAddressSchema }),
      run: async (input: UrlInput): Promise<Record<string, never>> => {
        await this.shower.show(input.url);
        return {};
      },
    };
  }
}
