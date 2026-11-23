import { HttpMethod } from '../../net/http-method';
import type { HttpClient } from '../../net/http-client';
import type { HttpResponse } from '../../net/http-response';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { OneClickUnsubscriber } from './one-click-unsubscriber';

/**
 * {@link OneClickUnsubscriber} over HTTPS, as RFC 8058 asks: the one form field, no cookies or
 * sign-in of the user's, and no redirects followed.
 */
export class HttpOneClickUnsubscriber extends OneClickUnsubscriber {
  public constructor(private readonly http: HttpClient) {
    super();
  }

  public async post(url: string): Promise<void> {
    if (new URL(url).protocol !== 'https:') {
      throw new UnexpectedResponseError('Only an HTTPS address unsubscribes.', 0);
    }
    const response: HttpResponse = await this.http.send({
      method: HttpMethod.Post,
      url,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
      manualRedirects: true,
    });
    if (response.status >= 400) {
      throw new UnexpectedResponseError(`The list answered ${String(response.status)}.`, response.status);
    }
  }
}
