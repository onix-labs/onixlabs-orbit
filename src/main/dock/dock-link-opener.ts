import type { ActionRegistry } from '../actions/action-registry';
import type { RegisteredAction } from '../actions/registered-action';
import type { AppLogger } from '../logging/app-logger';
import type { ExternalOpener } from '../security/external-opener';
import type { ExternalUrlPolicy } from '../security/external-url-policy';
import { LinkOpener } from './link-opener';

/**
 * Opens a docked app's new-window links in a browser tab, through the browser's internal
 * `browser.show-link` action when it offers one, which also takes the window from the app to the
 * browser so the page is in front of the user; otherwise in the user's default browser (HTTPS only).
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
    const showLink: RegisteredAction | undefined = this.actions.internal('browser.show-link');
    if (showLink !== undefined) {
      try {
        await showLink.invoke({ url });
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
