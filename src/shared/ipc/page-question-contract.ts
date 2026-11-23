import type { ZodType } from 'zod';

import type { PageChannel } from './page-channel';

/**
 * A question a web page's preload asks the main process and waits for, as `prompt()` must: the
 * page's own script is held until the answer comes (only the page's renderer waits, never Orbit).
 * The question is untrusted until checked; the answer is checked too before it goes back.
 */
export interface PageQuestionContract<TQuestion, TAnswer> {
  readonly channel: PageChannel;
  readonly question: ZodType<TQuestion>;
  readonly answer: ZodType<TAnswer>;
  /** What the page gets when the question can't be answered. */
  readonly refused: TAnswer;
}
