import { describe, expect, it } from 'vitest';

import { isAttachmentId } from './is-attachment-id';

describe('isAttachmentId', (): void => {
  it.each([`${'a'.repeat(64)}.png`, `${'a'.repeat(64)}.pdf`, `${'a'.repeat(64)}.mp3`])(
    'accepts a hash and a short extension: %s',
    (value: string): void => {
      expect(isAttachmentId(value)).toBe(true);
    },
  );

  it.each([
    '../secrets.png',
    `${'a'.repeat(64)}.png/../x`,
    `${'a'.repeat(64)}.PDF`,
    `${'a'.repeat(64)}.`,
    `${'a'.repeat(64)}.verylongextension`,
    `${'a'.repeat(64)}.tar.gz`,
    `${'a'.repeat(64)}.pdf\n`,
    `${'A'.repeat(64)}.png`,
  ])('refuses %s', (value: string): void => {
    expect(isAttachmentId(value)).toBe(false);
  });
});
