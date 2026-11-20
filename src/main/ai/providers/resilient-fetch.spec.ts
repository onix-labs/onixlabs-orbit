import { describe, expect, it } from 'vitest';

import type { FetchFunction } from './fetch-function';
import { ProviderError } from './provider-error';
import { resilientFetch } from './resilient-fetch';

describe('resilientFetch', (): void => {
  it('retries an overloaded (529) or throttled answer after the wait asked for', async (): Promise<void> => {
    const replies: Array<Response> = [
      new Response('{"type":"error","error":{"type":"overloaded_error"}}', { status: 529 }),
      new Response('', { status: 429, headers: { 'retry-after': '2' } }),
      new Response('ok', { status: 200 }),
    ];
    const waits: Array<number> = [];
    const fetcher: FetchFunction = resilientFetch(
      async (): Promise<Response> => Promise.resolve(replies.shift() ?? new Response('', { status: 500 })),
      async (milliseconds: number): Promise<void> => {
        waits.push(milliseconds);
        return Promise.resolve();
      },
      (): number => 0,
    );
    const response: Response = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST' });
    expect(response.status).toBe(200);
    expect(waits).toEqual([1000, 2000]);
  });

  it('names the host when the service cannot be reached', async (): Promise<void> => {
    const fetcher: FetchFunction = resilientFetch(
      async (): Promise<Response> => Promise.reject(new TypeError('fetch failed')),
      async (): Promise<void> => Promise.resolve(),
      (): number => 0,
    );
    await expect(fetcher('https://api.openai.com/v1/responses', { method: 'POST' })).rejects.toEqual(
      new ProviderError('Could not reach api.openai.com. Check the internet connection.', undefined),
    );
  });
});
