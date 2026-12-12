import { describe, expect, it } from 'vitest';

import { findMailMessageLink } from './find-mail-message-link';
import { formatMailMessageLink } from './format-mail-message-link';

describe('mail message links', (): void => {
  it('finds the message a written link names, in among other text', (): void => {
    const link: string = formatMailMessageLink({ accountId: 'account-1', messageId: 'AAMk/abc+def==' });
    const notes: string = `Made from an email from Sam.\nOpen it in Orbit: ${link}\nBring the slides.`;

    expect(findMailMessageLink(notes)).toEqual({ accountId: 'account-1', messageId: 'AAMk/abc+def==' });
  });

  it('finds nothing in text with no link, or a broken one', (): void => {
    expect(findMailMessageLink('Lunch with Sam')).toBeUndefined();
    expect(findMailMessageLink('orbit://mail/message?account=a&message=%E0%A4%A')).toBeUndefined();
    expect(findMailMessageLink('orbit://mail/message?account=&message=m1')).toBeUndefined();
  });
});
