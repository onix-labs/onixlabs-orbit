import { describe, expect, it } from 'vitest';

import { continueList } from './continue-list';
import type { TextEdit } from './text-edit';

function end(text: string): TextEdit {
  return { text, selectionStart: text.length, selectionEnd: text.length };
}

describe('continueList', (): void => {
  it('continues bullets, numbers and checklists', (): void => {
    expect(continueList(end('- one'))?.text).toBe('- one\n- ');
    expect(continueList(end('  9. nine'))?.text).toBe('  9. nine\n  10. ');
    expect(continueList(end('- [x] done'))?.text).toBe('- [x] done\n- [ ] ');
    expect(continueList(end('> - quoted'))?.text).toBe('> - quoted\n> - ');
  });

  it('ends the list on an empty item', (): void => {
    expect(continueList(end('- one\n- '))).toEqual({ text: '- one\n', selectionStart: 6, selectionEnd: 6 });
  });

  it('leaves ordinary lines to the text box', (): void => {
    expect(continueList(end('Just text'))).toBeUndefined();
  });
});
