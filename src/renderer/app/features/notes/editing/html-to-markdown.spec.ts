import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import { describe, expect, it } from 'vitest';

import { hasFormatting, htmlToMarkdown } from './html-to-markdown';

describe('htmlToMarkdown', (): void => {
  it('keeps headings, emphasis, links, lists, quotes, code and tables', (): void => {
    const html: string = `
      <h2>Plan</h2>
      <p>Ship <strong>the release</strong>, then <em>rest</em> and <del>panic</del>.<br>Next line.</p>
      <ul><li>One</li><li>Two<ul><li>Nested</li></ul></li></ul>
      <ol start="3"><li>Three</li></ol>
      <blockquote><p>Quoted</p></blockquote>
      <p>See <a href="https://example.com/a_(b)">the site</a> and <code>npm test</code>.</p>
      <pre><code class="language-ts">const a = 1;\n</code></pre>
      <table><tr><th>Name</th><th>Qty</th></tr><tr><td>Milk</td><td>2</td></tr></table>`;
    expect(htmlToMarkdown(html)).toBe(
      [
        '## Plan',
        '',
        'Ship **the release**, then *rest* and ~~panic~~.\\',
        'Next line.',
        '',
        '- One',
        '- Two',
        '  - Nested',
        '',
        '3. Three',
        '',
        '> Quoted',
        '',
        'See [the site](https://example.com/a_%28b%29) and `npm test`.',
        '',
        '```ts',
        'const a = 1;',
        '```',
        '',
        '| Name | Qty |',
        '| --- | --- |',
        '| Milk | 2 |',
      ].join('\n'),
    );
  });

  it('pastes plain styled text, as code editors copy it, as plain text', (): void => {
    expect(hasFormatting('<div><span style="color:red">const</span> a</div>')).toBe(false);
    expect(hasFormatting('<p>Hi <b>there</b></p>')).toBe(true);
  });

  describe('security', (): void => {
    const hostile: string = `
      <style>body { display: none }</style>
      <script>window.hacked = true;</script>
      <p onclick="steal()" style="color:red" onmouseover="steal()">Hello <b onload="x()">world</b></p>
      <img src="https://tracker.example/pixel.gif" onerror="steal()" alt="pixel">
      <picture><source srcset="https://tracker.example/a.webp"><img src="https://tracker.example/a.png"></picture>
      <iframe src="https://evil.example"></iframe>
      <a href="javascript:steal()">click me</a>
      <a href=" JaVaScRiPt:steal()">again</a>
      <a href="data:text/html,<script>steal()</script>">data</a>
      <a href="vbscript:msgbox(1)">vb</a>
      <svg onload="steal()"><script>steal()</script></svg>
      <object data="evil.swf"></object><embed src="evil.swf">
      <form action="https://evil.example"><input value="secret"><button>Go</button></form>`;
    const written: string = '<p>&lt;script&gt;alert(1)&lt;/script&gt; and &lt;img src=x onerror=alert(1)&gt;</p>';

    it('drops scripts, handlers, styles, frames, forms, pictures and unsafe links', (): void => {
      const markdown: string = htmlToMarkdown(hostile);
      expect(markdown).not.toMatch(/steal|hacked|display: none|tracker|evil|secret|javascript|vbscript|data:/i);
      expect(markdown).not.toMatch(/onclick|onerror|onload|onmouseover|style=/i);
      expect(markdown).toContain('Hello **world**');
      expect(markdown).toContain('click me');
      expect(markdown).not.toContain('](');
      expect(Reflect.get(window, 'hacked')).toBeUndefined();
    });

    it('turns HTML written as text into text, never into tags', (): void => {
      const markdown: string = htmlToMarkdown(`${hostile}${written}`);
      // Even with HTML let through (before the window's sanitizer), the paste renders as text.
      const html: string = new NoteMarkdown().toHtml(markdown, {
        allowHtml: true,
        resolveAttachment: (): undefined => undefined,
      });
      const rendered: HTMLElement = document.createElement('div');
      rendered.innerHTML = html;
      expect(rendered.querySelector('script, img, iframe, svg, object, embed, form, input, style')).toBeNull();
      expect(rendered.textContent).toContain('<script>alert(1)</script>');
      expect(rendered.textContent).toContain('<img src=x onerror=alert(1)>');
    });
  });
});
