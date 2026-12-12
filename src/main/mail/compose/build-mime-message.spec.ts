import { ItipMethod } from '@shared/calendar/ical/itip-method';
import { describe, expect, it } from 'vitest';

import { buildMimeMessage } from './build-mime-message';

describe('buildMimeMessage', (): void => {
  const message: string = buildMimeMessage({
    from: { name: 'Zoë Example', address: 'zoe@example.com' },
    to: [{ name: 'Ada', address: 'ada@example.com' }],
    cc: [],
    bcc: [{ name: '', address: 'hidden@example.com' }],
    subject: 'Café plans\r\nBcc: attacker@example.com',
    text: 'Hello',
    html: '<p>Hello</p>',
    date: new Date('2026-11-20T09:00:00Z'),
    inReplyTo: '<original@example.com>',
    references: '<first@example.com> <original@example.com>',
    boundary: 'orbit-boundary',
  });

  it('encodes non-ASCII names and subjects', (): void => {
    expect(message).toContain(`From: =?UTF-8?B?${Buffer.from('Zoë Example').toString('base64')}?= <zoe@example.com>`);
    expect(message).toContain('To: "Ada" <ada@example.com>');
  });

  it('splits a long non-ASCII subject into encoded words and folds the header', (): void => {
    const subject: string = 'Réunion trimestrielle — résultats, prévisions et décisions pour l’année prochaine';
    const long: string = buildMimeMessage({
      from: { name: '', address: 'zoe@example.com' },
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject,
      text: 'Hello',
      html: '<p>Hello</p>',
      date: new Date('2026-11-20T09:00:00Z'),
      boundary: 'orbit-boundary',
    });
    const header: string = /^Subject: [^\r\n]*(?:\r\n [^\r\n]*)*/m.exec(long)?.[0] ?? '';
    const lines: ReadonlyArray<string> = header.split('\r\n');
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((line: string): boolean => line.length <= 78)).toBe(true);
    const words: ReadonlyArray<string> = header.match(/=\?UTF-8\?B\?[^?]+\?=/g) ?? [];
    expect(words.every((word: string): boolean => word.length <= 75)).toBe(true);
    const decoded: string = words
      .map((word: string): string => Buffer.from(word.slice(10, -2), 'base64').toString('utf8'))
      .join('');
    expect(decoded).toBe(subject);
  });

  it('keeps the subject on one line, so it cannot add headers', (): void => {
    const headers: Array<string> = message.split('\r\n\r\n')[0]?.split('\r\n') ?? [];
    expect(headers.filter((line: string): boolean => line.startsWith('Bcc:'))).toEqual(['Bcc: hidden@example.com']);
  });

  it('threads the reply and carries both parts', (): void => {
    expect(message).toContain('In-Reply-To: <original@example.com>');
    expect(message).toContain(Buffer.from('<p>Hello</p>').toString('base64'));
    expect(message.endsWith('--orbit-boundary--\r\n')).toBe(true);
  });

  it('adds an invitation reply as a text/calendar alternative with its iTIP method', (): void => {
    const reply: string = buildMimeMessage({
      from: { name: '', address: 'zoe@example.com' },
      to: [{ name: '', address: 'organiser@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Accepted: Design sync',
      text: 'Accepted',
      html: '<p>Accepted</p>',
      date: new Date('2026-11-20T09:00:00Z'),
      calendarReply: 'BEGIN:VCALENDAR\r\nMETHOD:REPLY\r\nEND:VCALENDAR',
      boundary: 'orbit-boundary',
    });
    expect(reply).toContain('Content-Type: text/calendar; method=REPLY; charset="UTF-8"');
    expect(reply).toContain(Buffer.from('BEGIN:VCALENDAR\r\nMETHOD:REPLY\r\nEND:VCALENDAR').toString('base64'));
    expect(message).not.toContain('text/calendar');
  });

  it('sends an invitation as a text/calendar alternative of method REQUEST, as Gmail and Outlook expect', (): void => {
    const invitation: string = buildMimeMessage({
      from: { name: 'Zoe', address: 'zoe@example.com' },
      to: [
        { name: 'Ada', address: 'ada@example.com' },
        { name: '', address: 'grace@example.com' },
      ],
      cc: [],
      bcc: [],
      subject: 'Invitation: Design sync',
      text: 'You’re invited.',
      html: '<p>You’re invited.</p>',
      date: new Date('2026-11-20T09:00:00Z'),
      calendarReply: 'BEGIN:VCALENDAR\r\nMETHOD:REQUEST\r\nEND:VCALENDAR',
      calendarMethod: ItipMethod.Request,
      boundary: 'orbit-boundary',
    });
    expect(invitation).toContain('Content-Type: multipart/alternative; boundary="orbit-boundary"');
    expect(invitation).toContain('Content-Type: text/calendar; method=REQUEST; charset="UTF-8"');
    expect(invitation).toContain('To: "Ada" <ada@example.com>, grace@example.com');
  });

  it('sends files after the text and HTML, in a mixed message', (): void => {
    const withFiles: string = buildMimeMessage({
      from: { name: '', address: 'zoe@example.com' },
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Files',
      text: 'Hello',
      html: '<p>Hello</p>',
      date: new Date('2026-11-20T09:00:00Z'),
      boundary: 'orbit-boundary',
      attachments: [
        { name: 'report.pdf', contentType: 'application/pdf', bytes: new Uint8Array([1, 2, 3]) },
        { name: 'café "menu".txt', contentType: 'text/plain', bytes: new TextEncoder().encode('Soup') },
      ],
    });

    expect(withFiles).toContain('Content-Type: multipart/mixed; boundary="orbit-boundary-mixed"');
    expect(withFiles).toContain('Content-Type: multipart/alternative; boundary="orbit-boundary"');
    expect(withFiles).toContain('Content-Disposition: attachment; filename="report.pdf"');
    expect(withFiles).toContain(Buffer.from([1, 2, 3]).toString('base64'));
    expect(withFiles).toContain(`filename="caf_ menu.txt"; filename*=UTF-8''caf%C3%A9%20%22menu%22.txt`);
    expect(withFiles.indexOf('text/html')).toBeLessThan(withFiles.indexOf('report.pdf'));
    expect(withFiles.trimEnd().endsWith('--orbit-boundary-mixed--')).toBe(true);
  });

  it('never lets a file name add a header', (): void => {
    const hostile: string = buildMimeMessage({
      from: { name: '', address: 'zoe@example.com' },
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Files',
      text: 'Hello',
      html: '<p>Hello</p>',
      date: new Date('2026-11-20T09:00:00Z'),
      boundary: 'orbit-boundary',
      attachments: [{ name: 'a.txt"\r\nBcc: spy@example.com', contentType: 'text/plain', bytes: new Uint8Array() }],
    });

    expect(hostile).not.toMatch(/^Bcc: spy/m);
  });

  it('puts pictures shown in the body beside it, by Content-ID, and files after', (): void => {
    const withPicture: string = buildMimeMessage({
      from: { name: '', address: 'zoe@example.com' },
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Chart',
      text: 'See the chart',
      html: '<p><img src="cid:staged-1@orbit" alt="chart"></p>',
      date: new Date('2026-11-20T09:00:00Z'),
      boundary: 'orbit-boundary',
      attachments: [
        { name: 'chart.png', contentType: 'image/png', bytes: new Uint8Array([9]), contentId: 'staged-1@orbit' },
        { name: 'data.csv', contentType: 'text/csv', bytes: new Uint8Array([1]) },
      ],
    });

    expect(withPicture).toContain('Content-Type: multipart/mixed; boundary="orbit-boundary-mixed"');
    expect(withPicture).toContain(
      'Content-Type: multipart/related; type="multipart/alternative"; boundary="orbit-boundary-related"',
    );
    expect(withPicture).toContain('Content-Disposition: inline; filename="chart.png"\r\nContent-ID: <staged-1@orbit>');
    expect(withPicture).toContain('Content-Disposition: attachment; filename="data.csv"');
    expect(withPicture.indexOf('chart.png')).toBeLessThan(withPicture.indexOf('--orbit-boundary-related--'));
    expect(withPicture.indexOf('data.csv')).toBeGreaterThan(withPicture.indexOf('--orbit-boundary-related--'));
  });
});
