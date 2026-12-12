import type { PageArticle } from '@shared/web/page-article';
import type { PageArticleAnswer, PageArticleQuestion, PageReaderable } from '@shared/web/page-article-schema';
import {
  pageArticleContract,
  pageReadArticleContract,
  pageReaderableContract,
} from '@shared/ipc/contracts/page-article-contracts';
import type { ZodSafeParseResult } from 'zod';

import { extractArticle, looksLikeArticle } from './extract-article';

/** What the preload needs of Electron's `ipcRenderer`, so tests can stand in for it. */
export interface ArticlePort {
  send(channel: string, payload: unknown): void;
  on(channel: string, listener: (event: unknown, payload: unknown) => void): void;
}

/** How long after the page loads it is looked at, so late content counts. */
const settleMs: number = 800;

/**
 * In the page's isolated world: says once the page has loaded whether it looks like an article
 * (for the address bar's reader view button), and answers the main process's "what is your
 * article?", quoting its token. The top document only.
 * @param port Electron's `ipcRenderer`.
 * @param page The page's window.
 */
export function answerArticleRequests(port: ArticlePort, page: Window = window): void {
  if (page.top !== page) {
    return;
  }
  const report: () => void = (): void => {
    page.setTimeout((): void => {
      const answer: PageReaderable = { isReaderable: looksLikeArticle(page.document) };
      port.send(pageReaderableContract.channel, answer);
    }, settleMs);
  };
  if (page.document.readyState === 'complete') {
    report();
  } else {
    page.addEventListener('load', report, { once: true });
  }
  port.on(pageReadArticleContract.channel, (_event: unknown, payload: unknown): void => {
    const question: ZodSafeParseResult<PageArticleQuestion> = pageReadArticleContract.payload.safeParse(payload);
    if (!question.success) {
      return;
    }
    let article: PageArticle | null = null;
    try {
      article = extractArticle(page.document, question.data.withPictures === true);
    } catch {
      article = null;
    }
    const answer: PageArticleAnswer = { token: question.data.token, article };
    port.send(pageArticleContract.channel, answer);
  });
}
