import { describe, expect, it } from 'vitest';

import { largestPdfShown } from './largest-pdf-shown';
import { notePdfSchema } from './note-pdf-schema';
import { NotePdfStatus } from './note-pdf-status';

const pdf: Uint8Array = new TextEncoder().encode('%PDF-1.7\n');

describe('notePdfSchema', (): void => {
  it('passes a PDF’s bytes, and a missing or unshowable PDF without any', (): void => {
    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Ready, bytes: pdf }).success).toBe(true);
    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Missing, bytes: undefined }).success).toBe(true);
    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Unshowable, bytes: undefined }).success).toBe(true);
  });

  it('refuses bytes that are not a PDF, or too many of them', (): void => {
    const page: Uint8Array = new TextEncoder().encode('<html><script>');
    const huge: Uint8Array = new Uint8Array(largestPdfShown + 1);
    huge.set(pdf);

    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Ready, bytes: page }).success).toBe(false);
    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Ready, bytes: huge }).success).toBe(false);
  });

  it('refuses bytes alongside a PDF that is not ready', (): void => {
    expect(notePdfSchema.safeParse({ status: NotePdfStatus.Missing, bytes: pdf }).success).toBe(false);
  });
});
