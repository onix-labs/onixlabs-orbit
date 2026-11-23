import { describe, expect, it } from 'vitest';

import { parseMailtoUrl as parseForMail } from '../mail/parse-mailto-url';
import { safeMailtoUrl } from './safe-mailto-url';

describe('safeMailtoUrl', (): void => {
  it('keeps the addresses, copies, subject and message', (): void => {
    const safe: string | undefined = safeMailtoUrl(
      'mailto:ada@example.com,bob@example.com?cc=grace@example.com&subject=Hi%20%26%20bye&body=One%0D%0ATwo',
    );
    expect(parseForMail(safe ?? '')).toEqual({
      to: 'ada@example.com, bob@example.com',
      cc: 'grace@example.com',
      bcc: '',
      subject: 'Hi & bye',
      body: 'One\nTwo',
    });
  });

  it.each([
    'mailto:ada@example.com?bcc=spy@evil.example',
    'mailto:ada@example.com?BCC=spy@evil.example',
    'mailto:ada@example.com?%62cc=spy@evil.example',
    'mailto:ada@example.com?subject=x&bcc=spy@evil.example&bcc=other@evil.example',
    'mailto:ada@example.com?subject=x%26bcc%3Dspy@evil.example',
    'mailto:ada@example.com?body=x%26bcc=spy@evil.example',
    'mailto:ada@example.com%3Fbcc=spy@evil.example',
    'mailto:ada@example.com?cc=a@example.com%26bcc=spy@evil.example',
    'mailto:ada@example.com?subject=x%0D%0ABcc:%20spy@evil.example',
    'mailto:ada@example.com#?bcc=spy@evil.example',
  ])('never lets a blind copy through: %s', (url: string): void => {
    const safe: string | undefined = safeMailtoUrl(url);
    expect(safe).toBeDefined();
    expect(parseForMail(safe ?? '')?.bcc).toBe('');
  });

  it('refuses a link it can’t read, or that is too long once written out', (): void => {
    expect(safeMailtoUrl('https://example.com/')).toBeUndefined();
    expect(safeMailtoUrl('mailto:ada@example.com?subject=%')).toBeUndefined();
    expect(safeMailtoUrl(`mailto:ada@example.com?body=${'é'.repeat(10_000)}`)).toBeUndefined();
  });

  it('copes with half an emoji', (): void => {
    expect(safeMailtoUrl('mailto:ada@example.com?subject=\ud83d')).toBeDefined();
  });
});
