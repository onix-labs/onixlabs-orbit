import { afterEach, describe, expect, it, vi } from 'vitest';

import { FetchGraphTransport } from './fetch-graph-transport';
import { GraphError } from './graph-error';
import type { GraphResponse } from './graph-response';

describe('FetchGraphTransport', (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  it('waits out a 429 with Retry-After, then answers', async (): Promise<void> => {
    const replies: Array<Response> = [
      new Response('', { status: 429, headers: { 'retry-after': '3' } }),
      new Response('{"value":[]}', { status: 200 }),
    ];
    vi.stubGlobal('fetch', async (): Promise<Response> =>
      Promise.resolve(replies.shift() ?? new Response('', { status: 500 })),
    );
    const waits: Array<number> = [];
    const transport: FetchGraphTransport = new FetchGraphTransport(
      async (milliseconds: number): Promise<void> => {
        waits.push(milliseconds);
        return Promise.resolve();
      },
      (): number => 0,
    );
    const response: GraphResponse = await transport.send({
      method: 'GET',
      url: 'https://graph.microsoft.com/v1.0/me/todo/lists',
      accessToken: 't',
      body: undefined,
    });
    expect(response).toEqual({ status: 200, body: { value: [] } });
    expect(waits).toEqual([3000]);
  });

  it('says Graph could not be reached rather than "fetch failed"', async (): Promise<void> => {
    vi.stubGlobal('fetch', async (): Promise<Response> => Promise.reject(new TypeError('fetch failed')));
    await expect(
      new FetchGraphTransport().send({
        method: 'GET',
        url: 'https://graph.microsoft.com/v1.0/me/todo/lists',
        accessToken: 't',
        body: undefined,
      }),
    ).rejects.toThrow(new GraphError('Could not reach graph.microsoft.com. Check the internet connection.', 0));
  });
});
