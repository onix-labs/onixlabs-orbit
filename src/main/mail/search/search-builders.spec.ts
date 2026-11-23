import { describe, expect, it } from 'vitest';

import { buildGmailQuery } from './build-gmail-query';
import { buildGraphSearch } from './build-graph-search';

describe('buildGmailQuery', (): void => {
  it('quotes every word and turns filters into Gmail’s operators', (): void => {
    expect(
      buildGmailQuery('quarterly report', {
        from: 'Ada Lovelace',
        hasAttachment: true,
        isUnread: true,
        isFlagged: true,
        after: '2026-01-01',
        before: '2026-02-01',
      }),
    ).toBe(
      '"quarterly" "report" from:"Ada Lovelace" has:attachment is:unread is:starred after:2026/01/01 before:2026/02/01',
    );
  });

  it('keeps Gmail’s own syntax typed in a search as text', (): void => {
    expect(buildGmailQuery('from:boss OR -label:x {a b} "quoted', { to: 'x" OR "y' })).toBe(
      '"from:boss" "OR" "-label:x" "{a" "b}" "quoted" to:"x OR y"',
    );
  });
});

describe('buildGraphSearch', (): void => {
  it('makes every word a phrase and turns filters into KQL properties', (): void => {
    expect(buildGraphSearch('budget', { from: 'ada@example.com', hasAttachment: true, after: '2026-01-01' })).toBe(
      '"\\"budget\\" from:\\"ada@example.com\\" hasAttachments:true received>=2026-01-01"',
    );
  });

  it('keeps KQL typed in a search as text, quotes and backslashes taken out', (): void => {
    const built: string = buildGraphSearch('a" OR subject:x\\ NOT (b)', undefined);

    expect(built).toBe('"\\"a\\" \\"OR\\" \\"subject:x\\" \\"NOT\\" \\"(b)\\""');
    expect(built.slice(1, -1).replaceAll('\\"', '')).not.toContain('"');
  });
});
