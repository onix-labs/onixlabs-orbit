import { describe, expect, it } from 'vitest';

import { readBoundedBody } from './read-bounded-body';

function streamOf(chunks: ReadonlyArray<Uint8Array>): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller: ReadableStreamDefaultController<Uint8Array>): void {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }
      controller.close();
    },
  });
}

describe('readBoundedBody', (): void => {
  it('reads a body within the limit, in pieces', async (): Promise<void> => {
    const response: Response = new Response(streamOf([new Uint8Array([1, 2]), new Uint8Array([3])]));
    expect(await readBoundedBody(response, 3)).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('gives up on a body larger than the limit', async (): Promise<void> => {
    const response: Response = new Response(streamOf([new Uint8Array([1, 2]), new Uint8Array([3, 4])]));
    expect(await readBoundedBody(response, 3)).toBeUndefined();
  });

  it('gives up before reading when the declared length is too large', async (): Promise<void> => {
    const response: Response = new Response(new Uint8Array([1]), { headers: { 'content-length': '999999' } });
    expect(await readBoundedBody(response, 3)).toBeUndefined();
  });

  it('reads an empty body as empty', async (): Promise<void> => {
    expect(await readBoundedBody(new Response(null), 3)).toEqual(new Uint8Array());
  });
});
