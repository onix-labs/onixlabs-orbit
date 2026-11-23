import { describe, expect, it } from 'vitest';

import type { MailtoFields } from './mailto-fields';
import { parseMailtoUrl } from './parse-mailto-url';

describe('parseMailtoUrl', (): void => {
  it('reads the address, subject and body', (): void => {
    expect(parseMailtoUrl('mailto:ada@example.com?subject=Hello%20there&body=Line%20one%0D%0ALine%20two')).toEqual({
      to: 'ada@example.com',
      cc: '',
      subject: 'Hello there',
      body: 'Line one\nLine two',
    });
  });

  it('joins several addresses, from the link and its to=, and reads cc=', (): void => {
    expect(parseMailtoUrl('mailto:a@example.com,b@example.com?to=c@example.com&cc=d@example.com')).toEqual({
      to: 'a@example.com, b@example.com, c@example.com',
      cc: 'd@example.com',
      subject: '',
      body: '',
    });
  });

  it('keeps a plus as a plus, as addresses use it', (): void => {
    expect(parseMailtoUrl('mailto:ada+news@example.com?subject=1+1')?.to).toBe('ada+news@example.com');
    expect(parseMailtoUrl('mailto:ada+news@example.com?subject=1+1')?.subject).toBe('1+1');
  });

  it('reads an empty link as a blank message', (): void => {
    expect(parseMailtoUrl('MAILTO:')).toEqual({ to: '', cc: '', subject: '', body: '' });
  });

  it('never carries a blind copy or another header', (): void => {
    expect(parseMailtoUrl('mailto:a@example.com?bcc=spy@evil.example&reply-to=spy@evil.example&cc=')).toEqual({
      to: 'a@example.com',
      cc: '',
      subject: '',
      body: '',
    });
  });

  it('takes line breaks out of the addresses and subject, so no header can be added', (): void => {
    const fields: MailtoFields | undefined = parseMailtoUrl(
      'mailto:a@example.com%0D%0ABcc:spy@evil.example?subject=Hi%0D%0ABcc:%20spy',
    );
    expect(fields?.to).toBe('a@example.comBcc:spy@evil.example');
    expect(fields?.subject).toBe('Hi  Bcc: spy');
    expect(fields?.subject).not.toMatch(/[\r\n]/);
  });

  it('refuses what is not a readable mailto link', (): void => {
    expect(parseMailtoUrl('https://example.com/')).toBeUndefined();
    expect(parseMailtoUrl('mailto:%E0%A4%A')).toBeUndefined();
    expect(parseMailtoUrl(`mailto:a@example.com?body=${'x'.repeat(20_000)}`)).toBeUndefined();
  });
});
