import type { ReadableStreamReadResult } from 'node:stream/web';
import { TextDecoder } from 'node:util';

/**
 * Reads a newline-delimited JSON body (Ollama's progress stream) into one value per line. A line
 * that is not JSON is skipped rather than ending the stream.
 * @param body The response body.
 * @returns Returns the parsed lines, still unchecked.
 */
export async function* readJsonLines(body: ReadableStream<Uint8Array>): AsyncGenerator {
  const reader: ReadableStreamDefaultReader<Uint8Array> = body.getReader();
  const decoder: TextDecoder = new TextDecoder();
  let buffer: string = '';
  const parse: (line: string) => unknown = (line: string): unknown => {
    try {
      return JSON.parse(line);
    } catch {
      return undefined;
    }
  };
  try {
    for (;;) {
      const chunk: ReadableStreamReadResult<Uint8Array> = await reader.read();
      buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
      const lines: Array<string> = buffer.split('\n');
      buffer = chunk.done ? '' : (lines.pop() ?? '');
      for (const line of lines) {
        const value: unknown = line.trim() === '' ? undefined : parse(line);
        if (value !== undefined) {
          yield value;
        }
      }
      if (chunk.done) {
        return;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
