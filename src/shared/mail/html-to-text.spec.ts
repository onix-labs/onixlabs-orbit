import { describe, expect, it } from 'vitest';

import { htmlToText } from './html-to-text';

describe('htmlToText', (): void => {
  it('keeps the words and breaks lines at blocks', (): void => {
    expect(htmlToText('<p>Hello&nbsp;<b>Sam</b>,</p><p>See you &amp; Ada.</p>')).toBe('Hello Sam,\nSee you & Ada.');
  });

  it('drops scripts, styles and comments', (): void => {
    expect(htmlToText('<style>p{color:red}</style><script>alert(1)</script><!-- x --><p>Text</p>')).toBe('Text');
  });

  it('shows where a link really goes', (): void => {
    expect(htmlToText('<a href="https://evil.example/login">https://paypal.com</a>')).toBe(
      'https://paypal.com (https://evil.example/login)',
    );
  });

  it('decodes numeric entities', (): void => {
    expect(htmlToText('&#8217;&#x2014;')).toBe('’—');
  });
});
