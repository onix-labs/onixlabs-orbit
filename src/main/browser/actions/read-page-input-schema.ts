import { isTabId } from '@shared/browser/is-tab-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReadPageInput } from './read-page-input';

const longestText: number = 100_000;

/**
 * Checks a {@link ReadPageInput}.
 */
export const readPageInputSchema: ZodType<ReadPageInput> = z.strictObject({
  tabId: z.string().refine(isTabId, { message: 'Not a tab id.' }),
  maxLength: z.number().int().min(100).max(longestText).optional(),
});
