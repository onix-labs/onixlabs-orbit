import {
  type PageArticleAnswer,
  pageArticleAnswerSchema,
  type PageArticleQuestion,
  pageArticleQuestionSchema,
  type PageReaderable,
  pageReaderableSchema,
} from '../../web/page-article-schema';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/** Main process to page: pull the article out of the page, quoting this token. */
export const pageReadArticleContract: PageMessageContract<PageArticleQuestion> = {
  channel: PageChannel.ReadArticle,
  payload: pageArticleQuestionSchema,
};

/** Page to main process: the article (or none), with the token it was asked with. */
export const pageArticleContract: PageMessageContract<PageArticleAnswer> = {
  channel: PageChannel.Article,
  payload: pageArticleAnswerSchema,
};

/** Page to main process: whether the page looks like an article, once it has loaded. */
export const pageReaderableContract: PageMessageContract<PageReaderable> = {
  channel: PageChannel.Readerable,
  payload: pageReaderableSchema,
};
