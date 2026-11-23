import { describe, expect, it } from 'vitest';

import { keepTabHistory } from './keep-tab-history';
import type { TabHistory } from './tab-history';

function pages(count: number): Array<{ url: string; title: string }> {
  return Array.from({ length: count }, (_value: unknown, index: number): { url: string; title: string } => ({
    url: `https://a.example/${String(index)}`,
    title: `Page ${String(index)}`,
  }));
}

describe('keepTabHistory', (): void => {
  it('keeps the pages and the one shown', (): void => {
    expect(keepTabHistory(pages(3), 1)).toEqual({ entries: pages(3), index: 1 });
  });

  it('keeps web pages only, still pointing at the page shown', (): void => {
    const history: TabHistory | undefined = keepTabHistory(
      [
        { url: 'https://a.example/', title: 'A' },
        { url: 'file:///etc/passwd', title: 'Secrets' },
        { url: 'https://b.example/', title: 'B' },
      ],
      2,
    );
    expect(history).toEqual({
      entries: [
        { url: 'https://a.example/', title: 'A' },
        { url: 'https://b.example/', title: 'B' },
      ],
      index: 1,
    });
  });

  it('keeps no more than fifty pages about the one shown', (): void => {
    const history: TabHistory | undefined = keepTabHistory(pages(200), 150);
    expect(history?.entries).toHaveLength(50);
    expect(history?.entries[history.index]?.url).toBe('https://a.example/150');
  });

  it('keeps nothing when the page shown isn’t a web page, or the list makes no sense', (): void => {
    expect(keepTabHistory([{ url: 'about:blank', title: '' }], 0)).toBeUndefined();
    expect(keepTabHistory(pages(2), 5)).toBeUndefined();
    expect(keepTabHistory(pages(2), 0.5)).toBeUndefined();
  });
});
