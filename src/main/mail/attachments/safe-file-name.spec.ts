import { describe, expect, it } from 'vitest';

import { safeFileName } from './safe-file-name';

describe('safeFileName', (): void => {
  it.each([
    ['invoice.pdf', 'invoice.pdf'],
    ['../../.ssh/authorized_keys', '_.._.ssh_authorized_keys'],
    ['.hidden', 'hidden'],
    ['a<b>:c?.txt', 'abc.txt'],
    ['', 'attachment'],
    ['invoice\u202Efdp.app', 'invoicefdp.app'],
    ['report\u200B.pdf', 'report.pdf'],
  ])('turns %s into %s', (name: string, safe: string): void => {
    expect(safeFileName(name)).toBe(safe);
  });
});
