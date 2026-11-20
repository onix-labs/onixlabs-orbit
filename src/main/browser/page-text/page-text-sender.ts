import type { ReadTextRequest } from '@shared/browser/read-text-request';

/**
 * Sends a page's preload the request for its text.
 */
export abstract class PageTextSender {
  /**
   * @param contentsId The page.
   * @param request What to send.
   * @returns Returns `false` when the page is gone.
   */
  public abstract send(contentsId: number, request: ReadTextRequest): boolean;
}
