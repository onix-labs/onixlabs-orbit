import { HttpClient } from './http-client';
import { HttpMethod } from './http-method';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import { NetworkError } from './network-error';
import { retryDelay } from './retry-delay';

/** Retries after the first try, at most. */
const maximumRetries: number = 2;

/**
 * Wraps a {@link HttpClient} so a throttled answer (429 or 503 with a short `Retry-After`) is
 * retried after the wait the service asked for, and a GET that never reached the service is tried
 * once more. Anything else, and a longer wait, goes back to the caller, which backs off for longer.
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
        if (error instanceof NetworkError && request.method === HttpMethod.Get && attempt === 0) {
          await this.sleep(1000);
          continue;
        }
        throw error;
      }
      const wait: number | undefined =
        attempt < maximumRetries
          ? retryDelay(response.status, response.headers.get('retry-after'), attempt, this.now())
          : undefined;
      if (wait === undefined) {
        return response;
      }
      await this.sleep(wait);
    }
  }
}
