import { describe, expect, it } from 'vitest';

import { renderMailMarkdown } from './render-mail-markdown';

describe('renderMailMarkdown', (): void => {
  it('renders basic markdown', (): void => {
    const html: string = renderMailMarkdown('Hi **Ada**,\n\n- one\n- two');
    expect(html).toContain('<strong>Ada</strong>');
    expect(html).toContain('<li>one</li>');
  });

  it('shows raw HTML as text and drops unsafe links', (): void => {
    const html: string = renderMailMarkdown(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1)) [ok](https://example.com)',
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('href="https://example.com"');
  });

  it('shows only the message’s own pictures, by Content-ID, never one from the web', (): void => {
    const id: string = `staged-${'a'.repeat(32)}`;
    const html: string = renderMailMarkdown(
      `![chart](cid:${id}) ![pixel](https://tracker.example/p.gif) ![other](cid:staged-${'b'.repeat(32)})`,
      [id],
    );

    expect(html).toContain(`<img src="cid:${id}@orbit" alt="chart">`);
    expect(html).not.toContain('tracker.example');
    expect(html).not.toContain('bbbb');
  });

  it('escapes a picture’s name', (): void => {
    const id: string = `staged-${'c'.repeat(32)}`;

    expect(renderMailMarkdown(`![" onerror="x](cid:${id})`, [id])).not.toContain('" onerror');
  });
});
