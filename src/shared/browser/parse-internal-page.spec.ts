import { describe, expect, it } from 'vitest';

import { InternalPage } from './internal-page';
import { internalPageUrl } from './internal-page-url';
import { parseInternalPage } from './parse-internal-page';

describe('parseInternalPage', (): void => {
  it('reads the address of each of Orbit’s pages', (): void => {
    for (const page of Object.values(InternalPage)) {
      expect(parseInternalPage(internalPageUrl(page))).toBe(page);
    }
  });

  it('ignores letter case and a trailing slash', (): void => {
    expect(parseInternalPage(' ORBIT://History/ ')).toBe(InternalPage.History);
  });

  it('is not fooled by other addresses', (): void => {
    expect(parseInternalPage('orbit://settings')).toBeUndefined();
    expect(parseInternalPage('https://orbit/history')).toBeUndefined();
  });
});
