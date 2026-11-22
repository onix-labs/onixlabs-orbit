import { describe, expect, it } from 'vitest';

import { parseMailtoUrl } from './parse-mailto-url';

describe('parseMailtoUrl', (): void => {
  it('reads the address, subject and message', (): void => {
    expect(parseMailtoUrl('mailto:ada@example.com?subject=Engines%20today&body=Hello%2C%0D%0AAda')).toEqual({
      to: 'ada@example.com',
      cc: '',
      bcc: '',
      subject: 'Engines today',
      body: 'Hello,\nAda',
    });
  });

  it('joins several addresses, and takes cc and bcc', (): void => {
    expect(
      parseMailtoUrl(
        'mailto:ada@example.com,sam@example.com?to=kit@example.com&cc=lee@example.com&bcc=max@example.com',
      ),
    ).toMatchObject({
      to: 'ada@example.com,sam@example.com, kit@example.com',
      cc: 'lee@example.com',
      bcc: 'max@example.com',
    });
  });

  it('takes a link with no address at all', (): void => {
    expect(parseMailtoUrl('mailto:?subject=Hi')).toMatchObject({ to: '', subject: 'Hi' });
  });

  it('keeps a subject to one line, so a link cannot add headers', (): void => {
    expect(parseMailtoUrl('mailto:a@example.com?subject=Hi%0D%0ABcc:%20spy@example.com')?.subject).toBe(
      'Hi Bcc: spy@example.com',
    );
  });

  it('ignores every other field, such as who the message is from', (): void => {
    const draft: unknown = parseMailtoUrl('mailto:a@example.com?from=boss@example.com&in-reply-to=%3Cx%40y%3E');

    expect(JSON.stringify(draft)).not.toContain('boss@example.com');
    expect(JSON.stringify(draft)).not.toContain('x@y');
  });

  it('keeps a stray percent sign as written', (): void => {
    expect(parseMailtoUrl('mailto:a@example.com?subject=100%')?.subject).toBe('100%');
  });

  it('cuts a huge message short', (): void => {
    expect(parseMailtoUrl(`mailto:a@example.com?body=${'x'.repeat(50_000)}`)?.body).toHaveLength(20_000);
  });

  it('answers nothing for links that are not mailto links', (): void => {
    expect(parseMailtoUrl('https://example.com/?subject=Hi')).toBeUndefined();
  });
});
