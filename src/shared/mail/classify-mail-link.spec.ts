import { describe, expect, it } from 'vitest';

import { classifyMailLink } from './classify-mail-link';
import { MailLinkKind } from './mail-link-kind';

describe('classifyMailLink', (): void => {
  it.each([
    ['https://example.com/', MailLinkKind.Web],
    ['http://example.com/', MailLinkKind.Web],
    ['mailto:ada@example.com', MailLinkKind.Mail],
    ['javascript:alert(1)', MailLinkKind.Blocked],
    ['file:///etc/passwd', MailLinkKind.Blocked],
    ['https://user:pass@example.com/', MailLinkKind.Blocked],
    ['not a link', MailLinkKind.Blocked],
  ])('treats %s as %s', (url: string, kind: MailLinkKind): void => {
    expect(classifyMailLink(url)).toBe(kind);
  });
});
