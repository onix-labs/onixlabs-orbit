import { describeNetworkFailure } from '../../net/describe-network-failure';
import { retryDelay } from '../../net/retry-delay';
import { sleep } from '../../net/sleep';
import { GraphError } from './graph-error';
import type { GraphRequest } from './graph-request';
import type { GraphResponse } from './graph-response';
import { GraphTransport } from './graph-transport';

const timeout: number = 30_000;

/** Retries after the first try, at most, when Graph throttles. */
const maximumRetries: number = 2;

/**
 * {@link GraphTransport} over Node's `fetch`. Times are asked for in UTC, so Graph never answers
 * in a Windows time zone name. A throttled answer (429 or 503 with a short `Retry-After`) is
 * retried after the wait Graph asks for; a request that never reached Graph says why.
 */
export class FetchGraphTransport extends GraphTransport {
  public constructor(
    private readonly wait: (milliseconds: number) => Promise<void> = sleep,
    private readonly now: () => number = Date.now,
  ) {
    super();
  }

  public async send(request: GraphRequest): Promise<GraphResponse> {
    if (!request.url.startsWith('https://graph.microsoft.com/')) {
      throw new Error('Only Microsoft Graph is reached through this transport.');
    }
    for (let attempt: number = 0; ; attempt++) {
      let response: Response;
      try {
        response = await fetch(request.url, {
          method: request.method,
          headers: {
            Authorization: `Bearer ${request.accessToken}`,
            Accept: 'application/json',
            Prefer: 'outlook.timezone="UTC"',
            ...(request.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          },
          body: request.body === undefined ? null : JSON.stringify(request.body),
          signal: AbortSignal.timeout(timeout),
        });
      } catch (error: unknown) {
        throw new GraphError(describeNetworkFailure('graph.microsoft.com', error)[0], 0);
      }
      const delay: number | undefined =
        attempt < maximumRetries
          ? retryDelay(response.status, response.headers.get('retry-after') ?? undefined, attempt, this.now())
          : undefined;
      if (delay !== undefined) {
        await response.body?.cancel();
        await this.wait(delay);
        continue;
      }
      const text: string = await response.text();
      let body: unknown = undefined;
      if (text !== '') {
        try {
          body = JSON.parse(text);
        } catch {
          body = undefined;
        }
      }
      return { status: response.status, body };
    }
  }
}
