import type { GraphRequest } from './graph-request';
import type { GraphResponse } from './graph-response';
import { GraphTransport } from './graph-transport';

const timeout: number = 30_000;

/**
 * {@link GraphTransport} over Node's `fetch`. Times are asked for in UTC, so Graph never answers
 * in a Windows time zone name.
 */
export class FetchGraphTransport extends GraphTransport {
  public async send(request: GraphRequest): Promise<GraphResponse> {
    if (!request.url.startsWith('https://graph.microsoft.com/')) {
      throw new Error('Only Microsoft Graph is reached through this transport.');
    }
    const response: Response = await fetch(request.url, {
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
