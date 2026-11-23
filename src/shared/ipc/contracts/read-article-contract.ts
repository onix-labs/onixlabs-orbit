import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import type { PageArticle } from '../../web/page-article';
import { pageArticleSchema } from '../../web/page-article-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the article in one of the window's tabs, for reader view: plain-text blocks, or `null`
 * when the page has none.
 */
export const readArticleContract: InvokeContract<TabRequest, PageArticle | null> = {
  channel: IpcChannel.BrowserReadArticle,
  request: tabRequestSchema,
  response: pageArticleSchema.nullable(),
};
