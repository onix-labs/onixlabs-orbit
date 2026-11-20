import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';

/** No API call Orbit makes should take longer; a stuck one must not hold up a sync for ever. */
const timeoutMilliseconds: number = 60_000;

/**
 * {@link HttpClient} over Node's `fetch`, which runs off the main thread's event loop.
 */
export class FetchHttpClient extends HttpClient {
  public async send(request: HttpRequest): Promise<HttpResponse> {
    const response: Response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body ?? null,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMilliseconds),
    });
    const headers: Map<string, string> = new Map<string, string>();
    response.headers.forEach((value: string, name: string): void => {
      headers.set(name.toLowerCase(), value);
    });
    return { status: response.status, headers, body: await response.text() };
  }
}
