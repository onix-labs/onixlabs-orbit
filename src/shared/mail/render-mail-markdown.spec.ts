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
});
