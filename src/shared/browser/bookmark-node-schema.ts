import * as z from 'zod';
import type { ZodType } from 'zod';

import { BookmarkKind } from './bookmark-kind';
import type { BookmarkNode } from './bookmark-node';

/**
 * Checks a {@link BookmarkNode} and everything in it.
 */
export const bookmarkNodeSchema: ZodType<BookmarkNode> = z.lazy((): ZodType<BookmarkNode> =>
  z.object({
    id: z.string().min(1).max(100),
    kind: z.enum(BookmarkKind),
    title: z.string().max(2000),
    url: z.union([z.string().max(8192), z.undefined()]),
    children: z.array(bookmarkNodeSchema),
  }),
);
