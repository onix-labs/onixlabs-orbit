import type { ActionRegistry } from '../actions/action-registry';
import type { RegisteredAction } from '../actions/registered-action';
import type { AppLogger } from '../logging/app-logger';
import type { ExternalOpener } from '../security/external-opener';
import type { ExternalUrlPolicy } from '../security/external-url-policy';
import { LinkOpener } from './link-opener';

/**
 * Opens a docked app's new-window links in a browser tab, through the browser's `browser.open-tab`
 * action when it offers one, and otherwise in the user's default browser (HTTPS only).
 */
export class DockLinkOpener extends LinkOpener {
  public constructor(
    private readonly actions: ActionRegistry,
    private readonly policy: ExternalUrlPolicy,
    private readonly opener: ExternalOpener,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async open(url: string): Promise<void> {
    const openTab: RegisteredAction | undefined = this.actions.get('browser.open-tab');
    if (openTab !== undefined) {
      try {
        await openTab.invoke({ url });
        return;
      } catch (error: unknown) {
        this.logger.warn('dock', 'The browser could not open a link from a docked app.', error);
      }
    }
    if (this.policy.isAllowed(url)) {
      await this.opener.open(url);
    } else {
      this.logger.warn('dock', `Refused to open ${url} from a docked app.`);
    }
  }
}
