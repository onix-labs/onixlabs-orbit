import { describeNetworkFailure } from '../../net/describe-network-failure';
import { retryDelay } from '../../net/retry-delay';
import type { FetchFunction } from './fetch-function';
import { ProviderError } from './provider-error';

/** Retries after the first try, at most. */
const maximumRetries: number = 2;

/**
 * Wraps `fetch` for the AI services: a request the service throttled (429), could not serve (503)
 * or was overloaded for (Anthropic's 529) is retried after the `Retry-After` it asked for, before
 * any of the answer has streamed; a request that never reached the service fails with a message
 * that names the host. Cancelling still stops at once.
 * @param inner The `fetch` to wrap.
 * @param sleep Waits between tries.
 * @param now The time now, in milliseconds since the epoch.
 * @returns Returns the wrapped `fetch`.
 */
export function resilientFetch(
  inner: FetchFunction,
  sleep: (milliseconds: number) => Promise<void>,
  now: () => number,
): FetchFunction {
  return async (url: string, init: RequestInit): Promise<Response> => {
    for (let attempt: number = 0; ; attempt++) {
      let response: Response;
      try {
        response = await inner(url, init);
      } catch (error: unknown) {
        if (init.signal?.aborted === true) {
          throw error;
        }
        throw new ProviderError(describeNetworkFailure(new URL(url).host, error)[0], undefined);
      }
      // 529 is Anthropic's "overloaded": treat it like 503.
      const status: number = response.status === 529 ? 503 : response.status;
      const wait: number | undefined =
        attempt < maximumRetries
          ? retryDelay(status, response.headers.get('retry-after') ?? undefined, attempt, now())
          : undefined;
      if (wait === undefined || init.signal?.aborted === true) {
        return response;
      }
      await response.body?.cancel();
      await sleep(wait);
    }
  };
}
