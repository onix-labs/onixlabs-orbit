import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { NoteHtml } from './note-html';

describe('NoteHtml', (): void => {
  it('lets harmless HTML through and takes out anything that could run', (): void => {
    const html: NoteHtml = TestBed.inject(NoteHtml);
    const cleaned: string = html.clean(
      '<p onclick="x()">Hi <kbd>K</kbd><img src="x" onerror="x()"><iframe src="https://e.example"></iframe>' +
        '<a href="javascript:x()">bad</a><script>x()</script><input type="checkbox" data-task-index="0"></p>',
    );
    expect(cleaned).toContain('<kbd>K</kbd>');
    expect(cleaned).toContain('<input type="checkbox" data-task-index="0">');
    expect(cleaned).not.toMatch(/onclick|onerror|iframe|javascript|script/);
  });

  it('keeps its own classes and drops any that could borrow Orbit’s styles', (): void => {
    const html: NoteHtml = TestBed.inject(NoteHtml);
    const cleaned: string = html.clean(
      '<p id="app-root" class="pebble-button wiki-link">x</p><b class="notice">z</b><code class="language-ts">y</code>',
    );
    expect(cleaned).toBe('<p class="wiki-link">x</p><b>z</b><code class="language-ts">y</code>');
  });
});
