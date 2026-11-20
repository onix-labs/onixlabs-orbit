import { describe, expect, it } from 'vitest';

import { isAttachmentId } from './is-attachment-id';

describe('isAttachmentId', (): void => {
  it('accepts a hash and an image extension', (): void => {
    expect(isAttachmentId(`${'a'.repeat(64)}.png`)).toBe(true);
  });

  it.each(['../secrets.png', `${'a'.repeat(64)}.png/../x`, `${'a'.repeat(64)}.exe`, `${'A'.repeat(64)}.png`])(
    'refuses %s',
    (value: string): void => {
      expect(isAttachmentId(value)).toBe(false);
    },
  );
});
