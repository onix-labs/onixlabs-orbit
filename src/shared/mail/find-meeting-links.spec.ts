import { describe, expect, it } from 'vitest';

import { findMeetingLinks } from './find-meeting-links';

describe('findMeetingLinks', (): void => {
  it('finds a Google Meet link in text', (): void => {
    expect(findMeetingLinks('Join at https://meet.google.com/abc-defg-hij today.')).toEqual([
      'https://meet.google.com/abc-defg-hij',
    ]);
  });

  it('finds Teams and Zoom links in HTML, decoding ampersands', (): void => {
    const html: string =
      '<a href="https://teams.microsoft.com/l/meetup-join/19%3ameeting_x%40thread.v2/0?context=a&amp;b=c">Join</a>' +
      '<a href="https://us02web.zoom.us/j/8812345678?pwd=xyz">Zoom</a>';
    expect(findMeetingLinks(html)).toEqual([
      'https://teams.microsoft.com/l/meetup-join/19%3ameeting_x%40thread.v2/0?context=a&b=c',
      'https://us02web.zoom.us/j/8812345678?pwd=xyz',
    ]);
  });

  it('keeps the full link when its text repeats it without the passcode', (): void => {
    const html: string = '<a href="https://contoso.zoom.us/j/938?pwd=abc">https://contoso.zoom.us/j/938</a>';
    expect(findMeetingLinks(html)).toEqual(['https://contoso.zoom.us/j/938?pwd=abc']);
  });

  it('lists a link once and ignores ordinary links', (): void => {
    const text: string =
      'https://meet.google.com/abc-defg-hij and again https://meet.google.com/abc-defg-hij, https://example.com';
    expect(findMeetingLinks(text)).toHaveLength(1);
  });
});
