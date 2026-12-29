import * as z from 'zod';

import type { PagePromptQuestion } from '../../browser/page-prompt-question';
import { PageChannel } from '../page-channel';
import type { PageQuestionContract } from '../page-question-contract';

/** More than any question needs; the preload cuts longer ones before sending. */
export const maximumPromptLength: number = 10_000;

/**
 * A page's `prompt()`, asked by the page preload in its place (Electron has none). The answer is the
 * text the user typed, or `null` when they cancelled, as `prompt()` returns.
 */
export const pagePromptContract: PageQuestionContract<PagePromptQuestion, string | null> = {
  channel: PageChannel.Prompt,
  question: z.strictObject({
    message: z.string().max(maximumPromptLength),
    value: z.string().max(maximumPromptLength),
  }),
  answer: z.string().max(maximumPromptLength).nullable(),
  refused: null,
};
