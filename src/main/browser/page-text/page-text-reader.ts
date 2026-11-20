import { randomUUID } from 'node:crypto';

import type { PageText } from '@shared/browser/page-text';

import type { PageMessage } from '../../ipc/page-message';
import type { PageTextRequest } from './page-text-request';
import type { PageTextResult } from './page-text-result';
import type { PageTextSender } from './page-text-sender';
import { PageTextUnavailableError } from './page-text-unavailable-error';

const timeoutMs: number = 4000;

/**
 * Reads a page's visible text for agents, without `executeJavaScript`. The page preload reads
 * `document.body.innerText` in Electron's isolated world (the page's own scripts can't see or change
 * that code) and answers on a private channel. Each request carries a random token, and only an
 * answer from the same page's top frame quoting that token is accepted. The text itself is the
 * page's, so it is untrusted: the AI engine marks it so.
 */
export class PageTextReader {
  private readonly pending: Map<string, PageTextRequest> = new Map<string, PageTextRequest>();

  public constructor(
    private readonly sender: PageTextSender,
    private readonly newToken: () => string = randomUUID,
  ) {}

  public async read(contentsId: number, maxLength: number): Promise<PageTextResult> {
    const token: string = this.newToken();
    return new Promise<PageTextResult>((resolve: (text: PageTextResult) => void, reject: (error: Error) => void) => {
      const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
        this.pending.delete(token);
        reject(new PageTextUnavailableError('The page did not answer in time.'));
      }, timeoutMs);
      this.pending.set(token, {
        contentsId,
        resolve: (text: PageTextResult): void => {
          clearTimeout(timer);
          resolve(text);
        },
        reject: (error: Error): void => {
          clearTimeout(timer);
          reject(error);
        },
      });
      if (!this.sender.send(contentsId, { token, maxLength })) {
        this.pending.get(token)?.reject(new PageTextUnavailableError('The page is not open.'));
        this.pending.delete(token);
      }
    });
  }

  /** Takes an answer from a page's preload. */
  public receive(text: PageText, message: PageMessage): void {
    const request: PageTextRequest | undefined = this.pending.get(text.token);
    if (request?.contentsId !== message.senderId || !message.isTopFrame) {
      return;
    }
    this.pending.delete(text.token);
    request.resolve({ text: text.text, isTruncated: text.isTruncated });
  }
}
