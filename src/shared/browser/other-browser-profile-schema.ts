import * as z from 'zod';
import type { ZodType } from 'zod';

import type { OtherBrowserImportRequest, OtherBrowserImportResult, OtherBrowserProfile } from './other-browser-profile';

/** Checks a list of {@link OtherBrowserProfile}s. */
export const otherBrowserProfilesSchema: ZodType<ReadonlyArray<OtherBrowserProfile>> = z
  .array(
    z.strictObject({
      id: z.string().min(1).max(300),
      browser: z.string().max(100),
      profile: z.string().max(200),
      canImport: z.boolean(),
      note: z.string().max(500).optional(),
    }),
  )
  .max(200);

/** Checks an {@link OtherBrowserImportRequest}. */
export const otherBrowserImportRequestSchema: ZodType<OtherBrowserImportRequest> = z.strictObject({
  id: z.string().min(1).max(300),
  bookmarks: z.boolean(),
  history: z.boolean(),
});

/** Checks an {@link OtherBrowserImportResult}. */
export const otherBrowserImportResultSchema: ZodType<OtherBrowserImportResult> = z.strictObject({
  bookmarks: z.number().int().nonnegative(),
  skippedBookmarks: z.number().int().nonnegative(),
  visits: z.number().int().nonnegative(),
  problem: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
});
