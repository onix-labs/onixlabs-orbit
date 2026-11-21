import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';

import type { BrowserWindowController } from '../window/browser-window-controller';
import { PermissionPrompter } from './permission-prompter';
import type { ScreenSource } from './screen-source';

/**
 * Asks in the window of the page that asked, over the page. A page with no window (it closed)
 * gets no answer, which refuses.
 */
export class WindowPermissionPrompter extends PermissionPrompter {
  public constructor(private readonly windowOf: (contentsId: number) => BrowserWindowController | undefined) {
    super();
  }

  public async ask(
    contentsId: number,
    origin: string,
    permissions: ReadonlyArray<SitePermission>,
  ): Promise<PermissionDecision | undefined> {
    return this.windowOf(contentsId)?.askPermission(origin, permissions);
  }

  public async chooseScreen(
    contentsId: number,
    site: string,
    sources: ReadonlyArray<ScreenSource>,
  ): Promise<string | undefined> {
    return this.windowOf(contentsId)?.chooseScreen(site, sources);
  }

  public async confirmScreenShare(contentsId: number, site: string): Promise<boolean> {
    return (await this.windowOf(contentsId)?.confirmScreenShare(site)) === true;
  }
}
