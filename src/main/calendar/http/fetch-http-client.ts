import { describeNetworkFailure } from '../../net/describe-network-failure';
import { CalendarNetworkError } from './calendar-network-error';
import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';

const timeout: number = 30_000;
const maximumBytes: number = 20_000_000;

/**
 * {@link HttpClient} over the main process's `fetch`. Every request times out, answers larger
 * than 20 MB are refused, and redirects come back to the caller rather than being followed.
 */
export class FetchHttpClient extends HttpClient {
  public async send(request: HttpRequest): Promise<HttpResponse> {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body ?? null,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error: unknown) {
      throw new CalendarNetworkError(describeNetworkFailure(new URL(request.url).host, error)[0], { cause: error });
    }
    const length: number = Number(response.headers.get('content-length') ?? '0');
    if (length > maximumBytes) {
      throw new CalendarNetworkError('The server sent more than Orbit accepts.');
    }
    const body: string = await response.text();
    if (body.length > maximumBytes) {
      throw new CalendarNetworkError('The server sent more than Orbit accepts.');
    }
    const headers: Record<string, string> = {};
    response.headers.forEach((value: string, name: string): void => {
      headers[name.toLowerCase()] = value;
    });
    return { status: response.status, headers, body };
  }
}
