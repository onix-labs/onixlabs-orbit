import { describe, expect, it } from 'vitest';

import { ScriptedHttpClient } from '../testing/scripted-http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import { RetryingHttpClient } from './retrying-http-client';

describe('RetryingHttpClient (calendar)', (): void => {
  it('waits out a throttled calendarView page and asks again', async (): Promise<void> => {
    let calls: number = 0;
    const inner: ScriptedHttpClient = new ScriptedHttpClient((_request: HttpRequest): HttpResponse => {
      calls++;
      return calls === 1
        ? { status: 429, headers: { 'retry-after': '4' }, body: '' }
        : { status: 200, headers: {}, body: '{"value":[]}' };
    });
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
      method: 'GET',
      url: 'https://graph.microsoft.com/v1.0/me/calendarView',
      headers: {},
    });
    expect(response.status).toBe(200);
    expect(waits).toEqual([4000]);
  });
});
