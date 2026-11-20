import { describe, expect, it } from 'vitest';

import { htmlToMarkdown } from './html-to-markdown';

describe('htmlToMarkdown', (): void => {
  it('converts the common elements', (): void => {
    const html: string = `<!doctype html><html><head><title>T</title><style>p{}</style><script>alert(1)</script></head>
      <body><h1>Trip &amp; plan</h1><p>Book <strong>trains</strong> and <a href="https://t.example">hotels</a><br>soon</p>
      <ul><li><input type="checkbox" checked> Pack<ul><li>Socks</li></ul></li><li>Go</li></ul>
      <blockquote><p>Quote</p></blockquote><pre><code class="language-ts">let a = 1;
</code></pre><hr><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2|3</td></tr></table>
      <p><img src="images/map one.png" alt="Map"></p></body></html>`;
    expect(htmlToMarkdown(html)).toBe(
      [
        '# Trip & plan',
        'Book **trains** and [hotels](https://t.example)  \nsoon',
        '- [x] Pack\n  - Socks\n- Go',
        '> Quote',
        '```ts\nlet a = 1;\n```',
        '---',
        '| A | B |\n| --- | --- |\n| 1 | 2\\|3 |',
        '![Map](images/map%20one.png)',
      ].join('\n\n') + '\n',
    );
  });

  it('never keeps a script or a javascript link', (): void => {
    const markdown: string = htmlToMarkdown(
      '<p onclick="x()">Hi <a href="javascript:evil()">there</a></p><script>bad()</script>',
    );
    expect(markdown).toBe('Hi there\n');
  });

  it('closes paragraphs and items the way browsers do', (): void => {
    expect(htmlToMarkdown('<p>One<p>Two<ul><li>a<li>b</ul>')).toBe('One\n\nTwo\n\n- a\n- b\n');
  });
});
