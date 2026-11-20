import type { ReadableStreamReadResult } from 'node:stream/web';
import { TextDecoder } from 'node:util';

import type { ServerSentEvent } from './server-sent-event';

/**
 * Reads a `text/event-stream` body into events, following the parts of the format providers use:
 * `event:` and `data:` fields, comments, and events ended by a blank line. Chunks may split a line
 * anywhere, so lines are only read once their newline has arrived.
 * @param body The response body.
 * @returns Returns the events, in order.
 */
export async function* readServerSentEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ServerSentEvent> {
  const reader: ReadableStreamDefaultReader<Uint8Array> = body.getReader();
  const decoder: TextDecoder = new TextDecoder();
  let buffer: string = '';
  let event: string = '';
  let data: Array<string> = [];
  const take: (line: string) => ServerSentEvent | undefined = (line: string): ServerSentEvent | undefined => {
    if (line === '') {
      const complete: ServerSentEvent | undefined =
        data.length === 0 ? undefined : { event: event === '' ? 'message' : event, data: data.join('\n') };
      event = '';
      data = [];
      return complete;
    }
    if (line.startsWith(':')) {
      return undefined;
    }
    const colon: number = line.indexOf(':');
    const field: string = colon < 0 ? line : line.slice(0, colon);
    const value: string = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'event') {
      event = value;
    } else if (field === 'data') {
      data.push(value);
    }
    return undefined;
  };
  try {
    for (;;) {
      const chunk: ReadableStreamReadResult<Uint8Array> = await reader.read();
      buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
      let newline: number = buffer.indexOf('\n');
      while (newline >= 0) {
        const complete: ServerSentEvent | undefined = take(buffer.slice(0, newline).replace(/\r$/, ''));
        buffer = buffer.slice(newline + 1);
        if (complete !== undefined) {
          yield complete;
        }
        newline = buffer.indexOf('\n');
      }
      if (chunk.done) {
        const last: ServerSentEvent | undefined = take(buffer.replace(/\r$/, '')) ?? take('');
        if (last !== undefined) {
          yield last;
        }
        return;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
