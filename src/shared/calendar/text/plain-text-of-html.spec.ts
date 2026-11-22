import { describe, expect, it } from 'vitest';

import { plainTextOfHtml } from './plain-text-of-html';

describe('plainTextOfHtml', (): void => {
  it('turns Google’s formatted notes into lines of text', (): void => {
    expect(
      plainTextOfHtml(
        '<b>Agenda</b><br>1. Budget<br>2. Hiring<ul><li>Sam</li><li>Alex</li></ul><p>See <a href="https://example.com/doc">the doc</a> &amp; reply</p>',
      ),
    ).toBe('Agenda\n1. Budget\n2. Hiring\n• Sam\n• Alex\n\nSee the doc (https://example.com/doc) & reply');
  });

  it('leaves plain notes as they are', (): void => {
    expect(plainTextOfHtml('Bring 2 < 3 apples\n\nand a pen')).toBe('Bring 2 < 3 apples\n\nand a pen');
  });

  it('shows a link written as its own address once', (): void => {
    expect(plainTextOfHtml('<a href="https://meet.google.com/abc">https://meet.google.com/abc</a>')).toBe(
      'https://meet.google.com/abc',
    );
  });

  it('drops scripts, styles, handlers and links that are not web addresses', (): void => {
    const text: string = plainTextOfHtml(
      '<script>alert(1)</script><style>p{color:red}</style><img src=x onerror="alert(2)"><p onclick="alert(3)">Hi</p><a href="javascript:alert(4)">click</a><!-- <script>alert(5)</script> -->',
    );
    expect(text).toBe('Hi\nclick');
    expect(text).not.toMatch(/alert|<|javascript/);
  });

  it('never decodes into markup that survives as a tag', (): void => {
    expect(plainTextOfHtml('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>')).toBe('<script>alert(1)</script>');
    expect(plainTextOfHtml('<p>a &#0; b &#xD800; c &#65;</p>')).toBe('a b c A');
  });

  it('copes with broken and unclosed tags', (): void => {
    expect(plainTextOfHtml('<div>Open <b>bold <script>alert(1)')).toBe('Open bold');
    expect(plainTextOfHtml('<p>Cut off <a href="https://x.example')).toBe('Cut off');
  });

  it('reads hostile notes in good time', (): void => {
    const started: number = performance.now();
    plainTextOfHtml('<a href="https://x.example">'.repeat(4000) + '<script>'.repeat(4000) + '<!--'.repeat(4000));
    plainTextOfHtml(`<p>${'&#x41;'.repeat(15_000)}</p>`);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
