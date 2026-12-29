import * as z from 'zod';
import type { ZodType } from 'zod';

import { isSearchTemplate } from './is-search-template';
import { SearchEngine } from './search-engine';
import type { SearchSettings } from './search-settings';

/**
 * Checks a {@link SearchSettings}: a custom engine needs a web address with `%s` in it.
 */
export const searchSettingsSchema: ZodType<SearchSettings> = z
  .strictObject({
    engine: z.enum(SearchEngine),
    customUrl: z.string().max(2048),
    suggestionsEnabled: z.boolean(),
  })
  .refine(
    (settings: SearchSettings): boolean =>
      settings.engine !== SearchEngine.Custom || isSearchTemplate(settings.customUrl),
    { message: 'A custom search engine needs a web address with %s where the words go.', path: ['customUrl'] },
  );
