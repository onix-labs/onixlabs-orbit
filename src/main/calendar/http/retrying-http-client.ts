import { retryDelay } from '../../net/retry-delay';
import { CalendarNetworkError } from './calendar-network-error';
import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';

/** Retries after the first try, at most. */
const maximumRetries: number = 2;

/** Methods that only read, so trying them again after a network failure changes nothing. */
const readMethods: ReadonlySet<string> = new Set<string>(['GET', 'PROPFIND', 'REPORT']);

/**
 * Wraps a calendar {@link HttpClient} so a throttled answer (429 or 503 with a short
 * `Retry-After`, as Microsoft Graph and iCloud send) is retried after the wait asked for, and a
 * read that never reached the server is tried once more. Anything else goes back to the caller.
 */
export class RetryingHttpClient extends HttpClient {
  public constructor(
    private readonly inner: HttpClient,
    private readonly sleep: (milliseconds: number) => Promise<void>,
    private readonly now: () => number,
  ) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    for (let attempt: number = 0; ; attempt++) {
      let response: HttpResponse;
      try {
        response = await this.inner.send(request);
      } catch (error: unknown) {
        if (error instanceof CalendarNetworkError && readMethods.has(request.method) && attempt === 0) {
          await this.sleep(1000);
          continue;
        }
        throw error;
      }
      const wait: number | undefined =
        attempt < maximumRetries
          ? retryDelay(response.status, response.headers['retry-after'], attempt, this.now())
          : undefined;
      if (wait === undefined) {
        return response;
      }
      await this.sleep(wait);
    }
  }
}
