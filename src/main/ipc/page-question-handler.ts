import type { PageMessage } from './page-message';

/**
 * Answers a checked question from a web page, told only which page and frame asked.
 */
export type PageQuestionHandler<TQuestion, TAnswer> = (question: TQuestion, message: PageMessage) => Promise<TAnswer>;
