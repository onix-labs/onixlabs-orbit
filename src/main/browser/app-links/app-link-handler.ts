import type { AppLinkRequest } from './app-link-request';

/**
 * Takes the links pages follow that aren't web pages (`mailto:`, `zoommtg:`, `tel:`). The page view
 * has already stopped the navigation; this decides whether anything opens.
 */
export abstract class AppLinkHandler {
  public abstract request(link: AppLinkRequest): void;
}
