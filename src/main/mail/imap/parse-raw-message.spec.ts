import { MailBodyKind } from '@shared/mail/mail-body-kind';
import { describe, expect, it } from 'vitest';

import type { ParsedMail } from './parsed-mail';
import { parseRawMessage } from './parse-raw-message';
import { previewOfHead } from './preview-of-head';

function bytes(text: string): Uint8Array {
  return Buffer.from(text, 'latin1');
}

describe('parseRawMessage', (): void => {
  it('reads other character sets and encoded headers', async (): Promise<void> => {
    const mail: ParsedMail = await parseRawMessage(
      bytes(
        [
          'From: =?ISO-8859-1?Q?Ren=E9?= <rene@example.fr>',
          'Cc: Zoë <zoe@example.org>',
          'Subject: =?UTF-8?B?Q2Fmw6k=?=',
          'Content-Type: text/plain; charset=ISO-8859-1',
          'Content-Transfer-Encoding: quoted-printable',
          '',
          'Un caf=E9, s=27il vous pla=EEt.',
          '',
        ].join('\r\n'),
      ),
    );
    expect(mail.body).toEqual({ kind: MailBodyKind.Text, content: "Un café, s'il vous plaît.\n" });
    expect(mail.cc.map((address: { readonly address: string }): string => address.address)).toEqual([
      'zoe@example.org',
    ]);
  });

  it('keeps the HTML for the safety filter, untouched by the parser', async (): Promise<void> => {
    const mail: ParsedMail = await parseRawMessage(
      bytes('Content-Type: text/html; charset=utf-8\r\n\r\n<p onclick="steal()">Hi</p><script>steal()</script>\r\n'),
    );
    // The reading pane's sanitiser removes these; the parser must not pretend to.
    expect(mail.body.kind).toBe(MailBodyKind.Html);
    expect(mail.body.content).toContain('<p onclick="steal()">Hi</p>');
  });

  it('reads a malformed message as its text instead of failing', async (): Promise<void> => {
    const mail: ParsedMail = await parseRawMessage(
      bytes(
        [
          'Content-Type: multipart/mixed; boundary="never-closed"',
          'Content-Transfer-Encoding: base64',
          '',
          '--never-closed',
          'Content-Type: text/plain',
          'Content-Transfer-Encoding: base64',
          '',
          '!!!not base64 at all\u0000\u0001',
          '',
        ].join('\r\n'),
      ),
    );
    expect(mail.body.kind).toBe(MailBodyKind.Text);
  });

  it('reads garbage without throwing', async (): Promise<void> => {
    const noise: Uint8Array = new Uint8Array(4096).map((_value: number, index: number): number => (index * 7919) % 256);
    await expect(parseRawMessage(noise)).resolves.toMatchObject({ body: { kind: MailBodyKind.Text } });
  });

  it('keeps at most 200 files of a message that carries thousands', async (): Promise<void> => {
    const parts: Array<string> = [];
    for (let index: number = 0; index < 300; index++) {
      parts.push(
        '--b',
        `Content-Type: application/octet-stream; name="f${String(index)}.bin"`,
        `Content-Disposition: attachment; filename="f${String(index)}.bin"`,
        '',
        'x',
      );
    }
    const mail: ParsedMail = await parseRawMessage(
      bytes(['Content-Type: multipart/mixed; boundary="b"', '', ...parts, '--b--', ''].join('\r\n')),
    );
    expect(mail.parts).toHaveLength(200);
  });

  it('names a picture by its Content-ID, without the angle brackets', async (): Promise<void> => {
    const mail: ParsedMail = await parseRawMessage(
      bytes(
        [
          'Content-Type: multipart/related; boundary="r"',
          '',
          '--r',
          'Content-Type: text/html',
          '',
          '<img src="cid:pic@here">',
          '--r',
          'Content-Type: image/gif',
          'Content-ID: <pic@here>',
          'Content-Transfer-Encoding: base64',
          '',
          'R0lGODlhAQABAAAAACw=',
          '--r--',
          '',
        ].join('\r\n'),
      ),
    );
    expect(mail.parts[0]).toMatchObject({ contentId: 'pic@here', isInline: true, contentType: 'image/gif' });
  });

  it('offers to unsubscribe only through a safe link', async (): Promise<void> => {
    const mail: ParsedMail = await parseRawMessage(
      bytes(
        [
          'List-Unsubscribe: <http://evil.example/u>, <https://news.example/u?id=1>',
          'List-Unsubscribe-Post: List-Unsubscribe=One-Click',
          'Content-Type: text/plain',
          '',
          'News.',
          '',
        ].join('\r\n'),
      ),
    );
    expect(mail.unsubscribe).toBeDefined();
    expect(JSON.stringify(mail.unsubscribe)).not.toContain('http://evil.example');
  });
});

describe('previewOfHead', (): void => {
  it('gives a line of text from the start of a message', async (): Promise<void> => {
    await expect(
      previewOfHead(bytes('Subject: Hi\r\nContent-Type: text/html\r\n\r\n<p>Hello   <b>there</b></p>\r\n')),
    ).resolves.toBe('Hello there');
  });

  it('gives nothing for nothing', async (): Promise<void> => {
    await expect(previewOfHead(new Uint8Array(0))).resolves.toBe('');
  });
});
