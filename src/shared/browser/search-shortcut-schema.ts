import * as z from 'zod';
import type { ZodType } from 'zod';

import { isSearchTemplate } from './is-search-template';
import type { SearchShortcut } from './search-shortcut';

/**
 * Checks a {@link SearchShortcut}: a short lower-case word, a name, and a web address with `%s`.
 */
export const searchShortcutSchema: ZodType<SearchShortcut> = z.strictObject({
  keyword: z.string().regex(/^[a-z0-9]{1,15}$/),
  name: z.string().min(1).max(60),
  url: z.string().max(2048).refine(isSearchTemplate, { message: 'A search page needs %s where the words go.' }),
});
