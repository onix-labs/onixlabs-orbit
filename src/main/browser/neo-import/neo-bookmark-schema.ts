import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NeoBookmark } from './neo-bookmark';

/**
 * Checks one of Neo's bookmarks or folders (`{ id, kind, title, url?, icon?, children? }`), and
 * its folder's contents. Unknown keys are ignored: only what Orbit keeps is read.
 */
export const neoBookmarkSchema: ZodType<NeoBookmark> = z.lazy((): ZodType<NeoBookmark> =>
  z.object({
    kind: z.enum(['bookmark', 'folder']),
    title: z.string().max(2000),
    url: z.string().max(8192).optional(),
    children: z.array(neoBookmarkSchema).max(10_000).optional(),
  }),
);
