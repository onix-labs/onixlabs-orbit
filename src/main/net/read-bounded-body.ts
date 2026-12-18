/**
 * Reads a response's body, giving up as soon as it is larger than it may be, so a huge or endless
 * download costs no more than the limit.
 * @param response The response.
 * @param maximumBytes The most the body may be.
 * @returns Returns the body, or `undefined` when it is too large.
 */
export async function readBoundedBody(response: Response, maximumBytes: number): Promise<Uint8Array | undefined> {
  const declared: number = Number(response.headers.get('content-length') ?? '0');
  if (response.body === null) {
    return new Uint8Array();
  }
  if (declared > maximumBytes) {
    await response.body.cancel();
    return undefined;
  }
  const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
  const chunks: Array<Uint8Array> = [];
  let total: number = 0;
  for (;;) {
    const read: Awaited<ReturnType<typeof reader.read>> = await reader.read();
    if (read.done) {
      break;
    }
    total += read.value.byteLength;
    if (total > maximumBytes) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(read.value);
  }
  const body: Uint8Array = new Uint8Array(total);
  let offset: number = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
