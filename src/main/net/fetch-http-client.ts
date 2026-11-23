import { describeNetworkFailure } from './describe-network-failure';
import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import { NetworkError } from './network-error';

/** No API call Orbit makes should take longer; a stuck one must not hold up a sync for ever. */
const timeoutMilliseconds: number = 60_000;

/**
 * {@link HttpClient} over Node's `fetch`, which runs off the main thread's event loop.
 */
export class FetchHttpClient extends HttpClient {
  public async send(request: HttpRequest): Promise<HttpResponse> {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.binaryBody ?? request.body ?? null,
        redirect: request.manualRedirects === true ? 'manual' : 'error',
        signal:
          request.signal === undefined
            ? AbortSignal.timeout(timeoutMilliseconds)
            : AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMilliseconds)]),
      });
    } catch (error: unknown) {
      const [message, isTimeout] = describeNetworkFailure(new URL(request.url).host, error);
      throw new NetworkError(message, isTimeout, { cause: error });
    }
    const headers: Map<string, string> = new Map<string, string>();
    response.headers.forEach((value: string, name: string): void => {
      headers.set(name.toLowerCase(), value);
    });
    try {
      if (request.asBytes === true) {
        return { status: response.status, headers, body: '', bytes: new Uint8Array(await response.arrayBuffer()) };
      }
      return { status: response.status, headers, body: await response.text() };
    } catch (error: unknown) {
      const [message, isTimeout] = describeNetworkFailure(new URL(request.url).host, error);
      throw new NetworkError(message, isTimeout, { cause: error });
    }
  }
}
