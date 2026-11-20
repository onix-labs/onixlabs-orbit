import { describe, expect, it } from 'vitest';

import { HttpClient } from './http-client';
import { HttpMethod } from './http-method';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import { NetworkError } from './network-error';
import { RetryingHttpClient } from './retrying-http-client';
import { ScriptedHttpClient } from './scripted-http-client';

class OfflineOnceClient extends HttpClient {
  public calls: number = 0;

  public async send(_request: HttpRequest): Promise<HttpResponse> {
    this.calls++;
    if (this.calls === 1) {
      throw new NetworkError('Could not reach graph.microsoft.com.', false);
    }
    return Promise.resolve({ status: 200, headers: new Map<string, string>(), body: '{}' });
  }
}

describe('RetryingHttpClient', (): void => {
  it('retries a throttled request after the wait Retry-After asks for', async (): Promise<void> => {
    const inner: ScriptedHttpClient = new ScriptedHttpClient()
      .reply({ method: HttpMethod.Post, url: /sendMail$/, status: 429, headers: { 'retry-after': '2' } })
      .reply({ method: HttpMethod.Post, url: /sendMail$/, status: 202 });
    const waits: Array<number> = [];
    const client: RetryingHttpClient = new RetryingHttpClient(
      inner,
      async (milliseconds: number): Promise<void> => {
        waits.push(milliseconds);
        return Promise.resolve();
      },
      (): number => 0,
    );
    const response: HttpResponse = await client.send({
      method: HttpMethod.Post,
      url: 'https://graph.microsoft.com/v1.0/me/sendMail',
      headers: {},
    });
    expect(response.status).toBe(202);
    expect(waits).toEqual([2000]);
  });

  it('hands back a long Retry-After, and gives up after two retries', async (): Promise<void> => {
    const inner: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Get,
      url: /messages/,
      status: 503,
      repeat: true,
    });
    const client: RetryingHttpClient = new RetryingHttpClient(
      inner,
      async (): Promise<void> => Promise.resolve(),
      () => 0,
    );
    const response: HttpResponse = await client.send({
      method: HttpMethod.Get,
      url: 'https://x.test/messages',
      headers: {},
    });
    expect(response.status).toBe(503);
    expect(inner.sent).toHaveLength(3);
    const long: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Get,
      url: /messages/,
      status: 429,
      headers: { 'retry-after': '600' },
    });
    await new RetryingHttpClient(
      long,
      async (): Promise<void> => Promise.resolve(),
      () => 0,
    ).send({
      method: HttpMethod.Get,
      url: 'https://x.test/messages',
      headers: {},
    });
    expect(long.sent).toHaveLength(1);
  });

  it('tries a GET once more when the network failed', async (): Promise<void> => {
    const inner: OfflineOnceClient = new OfflineOnceClient();
    const client: RetryingHttpClient = new RetryingHttpClient(
      inner,
      async (): Promise<void> => Promise.resolve(),
      () => 0,
    );
    await expect(client.send({ method: HttpMethod.Get, url: 'https://x.test/', headers: {} })).resolves.toMatchObject({
      status: 200,
    });
    const post: OfflineOnceClient = new OfflineOnceClient();
    await expect(
      new RetryingHttpClient(
        post,
        async (): Promise<void> => Promise.resolve(),
        () => 0,
      ).send({
        method: HttpMethod.Post,
        url: 'https://x.test/',
        headers: {},
      }),
    ).rejects.toBeInstanceOf(NetworkError);
  });
});
