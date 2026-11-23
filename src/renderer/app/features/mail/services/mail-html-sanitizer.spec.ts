import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailHtmlSanitizer } from './mail-html-sanitizer';
import type { SanitizedMail } from './sanitized-mail';

describe('MailHtmlSanitizer', (): void => {
  let sanitizer: MailHtmlSanitizer;

  beforeEach((): void => {
    sanitizer = TestBed.inject(MailHtmlSanitizer);
  });

  it('removes scripts, forms, frames and event handlers', (): void => {
    const mail: SanitizedMail = sanitizer.sanitize(
      '<p onclick="steal()">Hi</p><script>steal()</script><form action="https://evil.example"><input name="p"></form>' +
        '<iframe src="https://evil.example"></iframe><img src=x onerror="steal()"><svg><script>steal()</script></svg>',
      false,
    );
    expect(mail.body).toContain('<p>Hi</p>');
    for (const banned of ['<script', 'onclick', 'onerror', '<form', '<input', '<iframe', 'steal']) {
      expect(mail.body).not.toContain(banned);
    }
  });

  it('turns links into ones the frame cannot follow, showing where they go', (): void => {
    const mail: SanitizedMail = sanitizer.sanitize(
      '<a href="http://paypa1.example/login" target="_top">https://www.paypal.com</a><a href="javascript:steal()">x</a>',
      false,
    );
    expect(mail.body).not.toMatch(/\shref=/);
    expect(mail.body).not.toContain('javascript');
    expect(mail.body).toContain('data-orbit-href="http://paypa1.example/login"');
    expect(mail.body).toContain('title="http://paypa1.example/login"');
    expect(mail.body).not.toContain('target');
  });

  it('does the same for image-map areas and SVG links', (): void => {
    const mail: SanitizedMail = sanitizer.sanitize(
      '<map name="m"><area shape="rect" coords="0,0,9,9" href="https://evil.example/a"></map>' +
        '<svg><a xlink:href="https://evil.example/b"><text>x</text></a><a href="https://evil.example/c"><text>y</text></a></svg>',
      false,
    );
    expect(mail.body).not.toMatch(/\shref=|xlink:href/);
    expect(mail.body).toContain('data-orbit-href="https://evil.example/a"');
    expect(mail.body).toContain('data-orbit-href="https://evil.example/b"');
    expect(mail.body).toContain('data-orbit-href="https://evil.example/c"');
  });

  it('holds back remote pictures and tracking pixels until they are allowed', (): void => {
    const html: string =
      '<img src="https://cdn.example/logo.png" alt="Logo"><img src="https://t.example/open.gif" width="1" height="1">' +
      '<img src="data:image/png;base64,AAAA"><table background="https://cdn.example/bg.png"></table>';
    const blocked: SanitizedMail = sanitizer.sanitize(html, false);
    expect(blocked.blockedImages).toBe(3);
    expect(blocked.body).not.toContain('https://');
    expect(blocked.body).toContain('data:image/png');

    const allowed: SanitizedMail = sanitizer.sanitize(html, true);
    expect(allowed.blockedImages).toBe(0);
    expect(allowed.body).toContain('src="https://cdn.example/logo.png"');
    expect(allowed.body).not.toContain('t.example');
  });

  it('keeps the sender’s styles apart from the body', (): void => {
    const mail: SanitizedMail = sanitizer.sanitize(
      '<html><head><style>h1 { color: brown; }</style></head><body><h1>News</h1></body></html>',
      false,
    );
    expect(mail.styles).toContain('color: brown');
    expect(mail.body).toBe('<h1>News</h1>');
  });

  it('shows a message’s own pictures in place of their cid: names, and nothing else there', (): void => {
    const pictures: ReadonlyMap<string, string> = new Map<string, string>([
      ['logo@acme', 'data:image/png;base64,iVBORw0KGgo='],
      ['chart@acme', 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+'],
    ]);
    const mail: SanitizedMail = sanitizer.sanitize(
      '<img src="cid:Logo@Acme"><img src="cid:chart@acme"><img src="cid:missing@acme">',
      false,
      pictures,
    );
    expect(mail.body).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(mail.body).not.toContain('svg');
    expect(mail.body).not.toContain('cid:');
    expect(mail.blockedImages).toBe(0);
  });

  it('folds quoted earlier messages behind Show quoted text, unless that is all there is', (): void => {
    const reply: SanitizedMail = sanitizer.sanitize(
      '<p>Sounds good.</p><div class="gmail_quote">On Tue, Sam wrote:<blockquote>Lunch?</blockquote></div>',
      false,
    );
    expect(reply.body).toContain(
      '<details class="orbit-quoted"><summary>Show quoted text</summary><div class="gmail_quote">',
    );

    const forward: SanitizedMail = sanitizer.sanitize('<blockquote type="cite">Only the original</blockquote>', false);
    expect(forward.body).toContain('<details class="orbit-quoted" open="">');
  });

  it('tells a designed message from a plain one, for dark mode', (): void => {
    expect(sanitizer.sanitize('<p>Hi</p>', false).isDesigned).toBe(false);
    expect(sanitizer.sanitize('<table bgcolor="#fff"><tr><td>Hi</td></tr></table>', false).isDesigned).toBe(true);
    expect(sanitizer.sanitize('<div style="background: #fafafa">Hi</div>', false).isDesigned).toBe(true);
  });
});
