import { describe, expect, it } from 'vitest';

import { highlightCode } from './highlight-code';

describe('highlightCode', (): void => {
  it('colours keywords, strings, numbers and comments', (): void => {
    expect(highlightCode('const name = "Orbit"; // 1', 'js')).toBe(
      '<span class="tok-keyword">const</span> name = <span class="tok-string">&quot;Orbit&quot;</span>; ' +
        '<span class="tok-comment">// 1</span>',
    );
    expect(highlightCode('return 42', '')).toBe(
      '<span class="tok-keyword">return</span> <span class="tok-number">42</span>',
    );
  });

  it('reads # as a comment in shell and Python', (): void => {
    expect(highlightCode('ls # list', 'bash')).toBe('ls <span class="tok-comment"># list</span>');
  });

  it('escapes everything it does not colour', (): void => {
    expect(highlightCode('<b onclick="x">', 'html')).toBe(
      '&lt;b onclick=<span class="tok-string">&quot;x&quot;</span>&gt;',
    );
  });
});
