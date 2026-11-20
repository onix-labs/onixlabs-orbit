import { z, type ZodType } from 'zod';

import { bookmarkNodeSchema } from './bookmark-node-schema';
import type { Bookmarks } from './bookmarks';

/**
 * Checks {@link Bookmarks}.
 */
export const bookmarksSchema: ZodType<Bookmarks> = z.object({ bar: bookmarkNodeSchema, other: bookmarkNodeSchema });
