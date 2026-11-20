import { describe, expect, it } from 'vitest';

import { linkifyText } from './linkify-text';
import { TextSegmentKind } from './text-segment-kind';

describe('linkifyText', (): void => {
  it('splits words and links, leaving trailing punctuation as text', (): void => {
    expect(linkifyText('See https://example.com/a. Thanks')).toEqual([
      { kind: TextSegmentKind.Text, text: 'See ' },
      { kind: TextSegmentKind.Link, text: 'https://example.com/a' },
      { kind: TextSegmentKind.Text, text: '. Thanks' },
    ]);
  });

  it('keeps text without links whole', (): void => {
    expect(linkifyText('No links <b>here</b>')).toEqual([{ kind: TextSegmentKind.Text, text: 'No links <b>here</b>' }]);
  });
});
