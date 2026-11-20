import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { parseIcs } from '@shared/calendar/ical/parse-ics';
import type { IcsComponent } from '@shared/calendar/ical/ics-component';
import type { IcsProperty } from '@shared/calendar/ical/ics-property';
import { unescapeIcsText } from '@shared/calendar/ical/unescape-ics-text';

import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpClient } from '../../http/http-client';
import type { HttpResponse } from '../../http/http-response';
import type { SubscriptionFetchResult } from './subscription-fetch-result';
import { normalizeSubscriptionUrl } from './normalize-subscription-url';

const maximumRedirects: number = 5;

/**
 * Fetches a read-only calendar published at a webcal or https address (holidays, sports fixtures,
 * a shared iCloud calendar's public link). Sends no credentials, and asks only for changes.
 */
export class SubscriptionFeed {
  public constructor(
    private readonly http: HttpClient,
    private readonly fallbackTimeZone: () => string,
  ) {}

  /**
   * @param address The subscription's address.
   * @param etag The ETag from the last fetch, so an unchanged feed is not downloaded again.
   * @returns Returns the feed's events, or that it has not changed.
   */
  public async fetch(address: string, etag?: string): Promise<SubscriptionFetchResult> {
    let url: string = normalizeSubscriptionUrl(address);
    for (let redirect: number = 0; redirect <= maximumRedirects; redirect++) {
      const response: HttpResponse = await this.http.send({
        method: 'GET',
        url,
        headers: { Accept: 'text/calendar', ...(etag === undefined ? {} : { 'If-None-Match': etag }) },
      });
      const location: string | undefined = response.headers['location'];
      if (response.status >= 300 && response.status < 400 && response.status !== 304 && location !== undefined) {
        url = normalizeSubscriptionUrl(new URL(location, url).toString());
        continue;
      }
      if (response.status === 304) {
        return { isUnchanged: true, etag };
      }
      if (response.status < 200 || response.status >= 300) {
        throw new CalendarHttpError(`The calendar's server answered ${String(response.status)}.`, response.status);
      }
      return {
        isUnchanged: false,
        calendar: readIcsEvents(response.body, { fallbackTimeZone: this.fallbackTimeZone(), ownEmails: [] }),
        etag: response.headers['etag'],
        name: this.nameOf(response.body),
      };
    }
    throw new CalendarHttpError('The calendar redirected too many times.', 310);
  }

  private nameOf(text: string): string | undefined {
    const calendar: IcsComponent | undefined = parseIcs(text)[0];
    const name: IcsProperty | undefined = calendar?.properties.find(
      (property: IcsProperty): boolean => property.name === 'X-WR-CALNAME',
    );
    return name === undefined ? undefined : unescapeIcsText(name.value).trim();
  }
}
