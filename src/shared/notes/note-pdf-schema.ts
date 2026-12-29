import * as z from 'zod';
import type { ZodType } from 'zod';

import { startsWithPdf } from '../files/starts-with-pdf';
import { largestPdfShown } from './largest-pdf-shown';
import type { NotePdf } from './note-pdf';
import { NotePdfStatus } from './note-pdf-status';

/**
 * Checks a {@link NotePdf}: bytes only when it is ready, and those must begin as a PDF does and be
 * no larger than Orbit shows.
 */
export const notePdfSchema: ZodType<NotePdf> = z.union([
  z.strictObject({
    status: z.literal(NotePdfStatus.Ready),
    bytes: z
      .instanceof(Uint8Array)
      .refine(
        (bytes: Uint8Array): boolean => bytes.byteLength <= largestPdfShown && startsWithPdf(bytes),
        'Not a PDF, or too large to show.',
      ),
  }),
  z.strictObject({
    status: z.enum([NotePdfStatus.Missing, NotePdfStatus.Unshowable]),
    bytes: z.undefined(),
  }),
]);
