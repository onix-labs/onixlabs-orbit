import { describe, expect, it } from 'vitest';

import { readServerSentEvents } from './read-server-sent-events';
import type { ServerSentEvent } from './server-sent-event';
import { streamOf } from '../testing/stream-of';

async function collect(chunks: ReadonlyArray<string>): Promise<ReadonlyArray<ServerSentEvent>> {
  const events: Array<ServerSentEvent> = [];
  for await (const event of readServerSentEvents(streamOf(chunks))) {
    events.push(event);
  }
  return events;
}

describe('readServerSentEvents', (): void => {
  it('reads named events and data', async (): Promise<void> => {
    await expect(collect(['event: ping\ndata: {"a":1}\n\n', 'data: two\n\n'])).resolves.toEqual([
      { event: 'ping', data: '{"a":1}' },
      { event: 'message', data: 'two' },
    ]);
  });

  it('joins lines split across chunks, and multi-line data', async (): Promise<void> => {
    await expect(collect(['da', 'ta: one\r\ndata: tw', 'o\r\n\r\n: comment\n\n'])).resolves.toEqual([
      { event: 'message', data: 'one\ntwo' },
    ]);
  });

  it('keeps an event that ends without a blank line', async (): Promise<void> => {
    await expect(collect(['data: [DONE]'])).resolves.toEqual([{ event: 'message', data: '[DONE]' }]);
  });
});
