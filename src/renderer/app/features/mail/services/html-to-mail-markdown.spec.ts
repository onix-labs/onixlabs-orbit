import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import { describe, expect, it } from 'vitest';

import { htmlToMailMarkdown } from './html-to-mail-markdown';

function markdownOf(html: string): string {
  return htmlToMailMarkdown(new DOMParser().parseFromString(html, 'text/html').body);
}

describe('htmlToMailMarkdown', (): void => {
  it('keeps bold, italic and links', (): void => {
    expect(markdownOf('Hello <b>Ada</b>, see <i>the plan</i> at <a href="https://example.com/p">this page</a>')).toBe(
      'Hello **Ada**, see *the plan* at [this page](https://example.com/p)',
    );
  });

  it('turns the editor’s lines and paragraphs into lines and paragraphs', (): void => {
    expect(markdownOf('<div>First line</div><div>Second line</div><p>New paragraph</p>')).toBe(
      'First line\nSecond line\n\nNew paragraph',
    );
  });

  it('keeps lists and quotes', (): void => {
    expect(markdownOf('<ul><li>Milk</li><li>Eggs</li></ul><ol><li>One</li><li>Two</li></ol>')).toBe(
      '- Milk\n- Eggs\n\n1. One\n2. Two',
    );
    expect(markdownOf('<blockquote>Quoted<br>twice</blockquote>')).toBe('> Quoted\n> twice');
  });

  it('keeps what the user typed as typed, even Markdown’s own marks', (): void => {
    const markdown: string = markdownOf('<div>2 * 3 = 6, file_name, [x] and # tag</div><div>- not a list</div>');

    expect(renderMailMarkdown(markdown)).not.toContain('<em>');
    expect(renderMailMarkdown(markdown)).not.toContain('<li>');
    expect(renderMailMarkdown(markdown)).toContain('2 * 3 = 6, file_name, [x] and # tag');
  });

  it('drops scripts, styles, pictures and unsafe links from pasted HTML', (): void => {
    const markdown: string = markdownOf(
      '<script>alert(1)</script><style>p{}</style><img src="https://tracker.example/pixel.gif">' +
        '<a href="javascript:alert(1)">click</a> <span onclick="steal()">text</span>',
    );

    expect(markdown).toBe('click text');
    const html: string = renderMailMarkdown(markdown);
    expect(html).not.toMatch(/<script|<img|javascript:|onclick|tracker\.example/);
  });

  it('turns HTML typed as text into text, never markup', (): void => {
    const markdown: string = markdownOf('<div>&lt;img src=x onerror=alert(1)&gt;</div>');

    expect(renderMailMarkdown(markdown)).not.toContain('<img');
  });
});
