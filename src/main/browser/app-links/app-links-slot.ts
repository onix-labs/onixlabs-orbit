import { AppLinkHandler } from './app-link-handler';
import type { AppLinkRequest } from './app-link-request';

/**
 * Lends the browser's handling of links to other apps to the dock, so a meeting link in a docked
 * chat app is asked about as one in a tab is. Until the browser provides it, such links go nowhere.
 */
export class AppLinksSlot extends AppLinkHandler {
  private handler: AppLinkHandler | undefined = undefined;

  public provide(handler: AppLinkHandler): void {
    if (this.handler !== undefined) {
      throw new Error('The app links were already provided.');
    }
    this.handler = handler;
  }

  public request(link: AppLinkRequest): void {
    this.handler?.request(link);
  }
}
