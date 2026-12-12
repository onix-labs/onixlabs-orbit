import { randomUUID } from 'node:crypto';

import type { PageArticle } from '@shared/web/page-article';
import type { PageArticleAnswer } from '@shared/web/page-article-schema';

/** How long a page has to answer. */
const timeoutMs: number = 5000;

/** Asks a page's preload for its article; Electron's in the app, a stand-in in tests. */
export abstract class PageArticleSender {
  /**
   * @param withPictures Whether the page should send its pictures' addresses too.
   * @returns Returns `false` when the page isn't open.
   */
  public abstract send(contentsId: number, token: string, withPictures: boolean): boolean;
}

/** Where a page's answer came from, as Electron (not the page) says. */
export interface PageArticleSource {
  readonly senderId: number;
  readonly isTopFrame: boolean;
}

interface Pending {
  readonly contentsId: number;
  readonly resolve: (article: PageArticle | undefined) => void;
}

/**
 * Reads the article in a web page, for reader view and for any part that wants a page's article
 * (Notes, saving a page): the page preload pulls it out with Mozilla's Readability in Electron's
 * isolated world and answers as plain-text blocks, never HTML. Each question carries a random token,
 * and only an answer from the same page's top document quoting it counts. The article is the page's
 * text, so it stays untrusted wherever it goes.
 */
export class PageArticleReader {
  private readonly pending: Map<string, Pending> = new Map<string, Pending>();

  public constructor(
    private readonly sender: PageArticleSender,
    private readonly newToken: () => string = randomUUID,
  ) {}

  /**
   * @param contentsId The page.
   * @param withPictures Whether to bring the pictures' addresses (saving a page), or text alone.
   * @returns Returns the article, or `undefined` when the page has none, isn't open or didn't answer.
   */
  public async read(contentsId: number, withPictures: boolean = false): Promise<PageArticle | undefined> {
    const token: string = this.newToken();
    return new Promise<PageArticle | undefined>((resolve: (article: PageArticle | undefined) => void): void => {
      const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
        this.pending.delete(token);
        resolve(undefined);
      }, timeoutMs);
      this.pending.set(token, {
        contentsId,
        resolve: (article: PageArticle | undefined): void => {
          clearTimeout(timer);
          resolve(article);
        },
      });
      if (!this.sender.send(contentsId, token, withPictures)) {
        this.pending.get(token)?.resolve(undefined);
        this.pending.delete(token);
      }
    });
  }

  /** Takes a page's answer. */
  public receive(answer: PageArticleAnswer, source: PageArticleSource): void {
    const request: Pending | undefined = this.pending.get(answer.token);
    if (request?.contentsId !== source.senderId || !source.isTopFrame) {
      return;
    }
    this.pending.delete(answer.token);
    request.resolve(answer.article ?? undefined);
  }
}
