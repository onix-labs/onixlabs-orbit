import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AppleNoteListing } from './apple-note-listing';

/**
 * Checks what the listing script answers: Notes' own data is not trusted to be well formed.
 */
export const appleNoteListingSchema: ZodType<ReadonlyArray<AppleNoteListing>> = z.array(
  z.object({
    id: z.string().min(1).max(500),
    name: z.string().max(10_000),
    account: z.string().max(500),
    folder: z.array(z.string().max(500)).max(64),
    isLocked: z.boolean(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  }),
);
