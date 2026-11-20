import { describe, expect, it } from 'vitest';

import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpRequest } from '../../http/http-request';
import type { HttpResponse } from '../../http/http-response';
import { ScriptedHttpClient } from '../../testing/scripted-http-client';
import type { SubscriptionFetchResult } from './subscription-fetch-result';
import { SubscriptionFeed } from './subscription-feed';

const feed: string =
  'BEGIN:VCALENDAR\r\nX-WR-CALNAME:UK holidays\r\nBEGIN:VEVENT\r\nUID:xmas\r\nDTSTART;VALUE=DATE:20261225\r\nSUMMARY:Christmas Day\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';

describe('SubscriptionFeed', (): void => {
  it('turns webcal into https, follows redirects and reads the feed', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse =>
      request.url.includes('/old')
        ? { status: 302, headers: { location: '/new.ics' }, body: '' }
        : { status: 200, headers: { etag: '"v1"' }, body: feed },
    );
    const result: SubscriptionFetchResult = await new SubscriptionFeed(http, (): string => 'Europe/London').fetch(
      'webcal://calendars.example.com/old',
    );
    expect(http.requests.map((request: HttpRequest): string => request.url)).toEqual([
      'https://calendars.example.com/old',
      'https://calendars.example.com/new.ics',
    ]);
    expect(result).toMatchObject({ isUnchanged: false, etag: '"v1"', name: 'UK holidays' });
    expect(result.calendar?.events[0]).toMatchObject({ title: 'Christmas Day', isAllDay: true });
  });

  it('asks only for changes', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 304,
      headers: {},
      body: '',
    }));
    const result: SubscriptionFetchResult = await new SubscriptionFeed(http, (): string => 'UTC').fetch(
      'https://example.com/a.ics',
      '"v1"',
    );
    expect(result.isUnchanged).toBe(true);
    expect(http.requests[0]?.headers['If-None-Match']).toBe('"v1"');
  });

  it('refuses plain http, and redirects to it', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 301,
      headers: { location: 'http://example.com/a.ics' },
      body: '',
    }));
    const subscriptions: SubscriptionFeed = new SubscriptionFeed(http, (): string => 'UTC');
    await expect(subscriptions.fetch('http://example.com/a.ics')).rejects.toBeInstanceOf(CalendarHttpError);
    await expect(subscriptions.fetch('https://example.com/a.ics')).rejects.toBeInstanceOf(CalendarHttpError);
  });
});
