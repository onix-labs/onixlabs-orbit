import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';

import type { BrowserWindowController } from '../window/browser-window-controller';
import { PermissionPrompter } from './permission-prompter';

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
}
