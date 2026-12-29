import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NotesMirrorStatus } from './notes-mirror-status';

/**
 * Checks a {@link NotesMirrorStatus}.
 */
export const notesMirrorStatusSchema: ZodType<NotesMirrorStatus> = z.object({
  folder: z.union([z.string(), z.undefined()]),
  lastSyncedAt: z.union([z.string(), z.undefined()]),
  lastError: z.union([z.string(), z.undefined()]),
  notes: z.number().int().nonnegative(),
});
