import type { ReadableStreamReadResult } from 'node:stream/web';

import { describeNetworkFailure } from '../../net/describe-network-failure';
import { CalendarNetworkError } from './calendar-network-error';
import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import { isCertificateFailure } from './is-certificate-failure';

const timeout: number = 30_000;
const defaultMaximumBytes: number = 20_000_000;

/**
 * {@link HttpClient} over the main process's `fetch`. Every request times out; an answer larger
 * than the limit (20 MB) is cut off as it arrives, whatever its Content-Length says; a certificate
 * that isn't for the host, or can't be trusted, stops the request before anything is sent; and
 * redirects come back to the caller rather than being followed.
 */
export class FetchHttpClient extends HttpClient {
  public constructor(private readonly maximumBytes: number = defaultMaximumBytes) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    const host: string = new URL(request.url).host;
    const controller: AbortController = new AbortController();
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.bytes ?? request.body ?? null,
        redirect: 'manual',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]),
      });
    } catch (error: unknown) {
      throw this.failure(host, error);
    }
    const length: number = Number(response.headers.get('content-length') ?? '0');
    if (length > this.maximumBytes) {
      controller.abort();
      throw new CalendarNetworkError(`${host} sent more than Orbit accepts.`);
    }
    let body: string;
    try {
      body = await this.readBody(response, controller, host);
    } catch (error: unknown) {
      if (error instanceof CalendarNetworkError) {
        throw error;
      }
      throw this.failure(host, error);
    }
    const headers: Record<string, string> = {};
    response.headers.forEach((value: string, name: string): void => {
      headers[name.toLowerCase()] = value;
    });
    return { status: response.status, headers, body };
  }

  /** The body as text, read no further than the limit. */
  private async readBody(response: Response, controller: AbortController, host: string): Promise<string> {
    if (response.body === null) {
      return '';
    }
    const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
    const chunks: Array<Uint8Array> = [];
    let total: number = 0;
    for (;;) {
      const read: ReadableStreamReadResult<Uint8Array> = await reader.read();
      if (read.done) {
        break;
      }
      total += read.value.byteLength;
      if (total > this.maximumBytes) {
        // Nothing more is read from the server.
        controller.abort();
        throw new CalendarNetworkError(`${host} sent more than Orbit accepts.`);
      }
      chunks.push(read.value);
    }
    return Buffer.concat(chunks).toString('utf8');
  }

  private failure(host: string, error: unknown): CalendarNetworkError {
    if (isCertificateFailure(error)) {
      return new CalendarNetworkError(
        `${host} showed a certificate that isn’t for it, or can’t be trusted, so Orbit stopped before sending anything.`,
        { cause: error },
      );
    }
    return new CalendarNetworkError(describeNetworkFailure(host, error)[0], { cause: error });
  }
}
