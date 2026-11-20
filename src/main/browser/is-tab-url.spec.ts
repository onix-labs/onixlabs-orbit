import { describe, expect, it } from 'vitest';

import { isTabUrl } from './is-tab-url';
import { isViewSourceUrl } from './is-view-source-url';

describe('isTabUrl', (): void => {
  it('allows web pages and their source', (): void => {
    expect(isTabUrl('https://a.example/')).toBe(true);
    expect(isTabUrl('view-source:https://a.example/page')).toBe(true);
    expect(isViewSourceUrl('VIEW-SOURCE:http://a.example/')).toBe(true);
  });

  it('refuses the source of anything that is not a web page', (): void => {
    expect(isTabUrl('view-source:file:///etc/passwd')).toBe(false);
    expect(isTabUrl('view-source:view-source:https://a.example/')).toBe(false);
    expect(isTabUrl('view-source:')).toBe(false);
    expect(isTabUrl('file:///etc/passwd')).toBe(false);
  });
});
