import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BookmarkRequest } from './bookmark-request';

/**
 * Checks a {@link BookmarkRequest}.
 */
export const bookmarkRequestSchema: ZodType<BookmarkRequest> = z.strictObject({ id: z.string().min(1).max(100) });
