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
});
