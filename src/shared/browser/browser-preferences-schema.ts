import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BrowserPreferences } from './browser-preferences';
import { PdfHandling } from './pdf-handling';
import { ReaderFont, ReaderTheme } from './reader-style';
import type { SearchShortcut } from './search-shortcut';
import { spellCheckLanguageSchema } from './spell-check-language-schema';
import { searchShortcutSchema } from './search-shortcut-schema';

/**
 * Checks {@link BrowserPreferences}.
 */
export const browserPreferencesSchema: ZodType<BrowserPreferences> = z.strictObject({
  pdfs: z.enum(PdfHandling),
  blockAds: z.boolean(),
  blockAdsInDockedApps: z.boolean(),
  sleepTabsAfterMinutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60),
  searchShortcuts: z
    .array(searchShortcutSchema)
    .max(50)
    .refine(
      (shortcuts: ReadonlyArray<SearchShortcut>): boolean =>
        new Set(shortcuts.map((shortcut: SearchShortcut): string => shortcut.keyword)).size === shortcuts.length,
      { message: 'Each search shortcut needs its own word.' },
    ),
  blockThirdPartyCookies: z.boolean(),
  httpsFirst: z.boolean(),
  importOffered: z.boolean(),
  developerTools: z.boolean(),
  spellCheckLanguages: z.array(spellCheckLanguageSchema).max(20),
  locationExplained: z.boolean(),
  shortcuts: z
    .record(z.string().max(80), z.string().max(80))
    .refine((shortcuts: Readonly<Record<string, string>>): boolean => Object.keys(shortcuts).length <= 300, {
      message: 'Too many shortcuts.',
    }),
  reader: z.strictObject({
    font: z.enum(ReaderFont),
    size: z.number().int().min(1).max(5),
    theme: z.enum(ReaderTheme),
  }),
});
