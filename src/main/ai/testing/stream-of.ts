import { TextEncoder } from 'node:util';

/**
 * A response body that delivers each string as its own chunk, as a slow network might.
 * @param chunks The chunks.
 * @returns Returns the stream.
 */
export function streamOf(chunks: ReadonlyArray<string>): ReadableStream<Uint8Array> {
  const encoder: TextEncoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start: (controller: ReadableStreamDefaultController<Uint8Array>): void => {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}
