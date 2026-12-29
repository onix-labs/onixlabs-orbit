import * as z from 'zod';
import type { ZodType } from 'zod';

import { bookmarkNodeSchema } from './bookmark-node-schema';
import type { Bookmarks } from './bookmarks';

/**
 * Checks {@link Bookmarks}.
 */
export const bookmarksSchema: ZodType<Bookmarks> = z.object({ root: bookmarkNodeSchema });
