import { FileChangedError } from './file-changed-error';

/**
 * Reads a file the user gave the window (chosen, dropped or pasted), refusing it when the bytes
 * read are not the size the file had when it was given, as when it is still being written.
 * @param file The file.
 * @returns Returns its bytes.
 * @throws FileChangedError when its size changed, or it could not be read to the end.
 */
export async function readFileBytes(file: File): Promise<Uint8Array> {
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch (error: unknown) {
    // Chromium refuses to read a file changed since it was chosen (NotReadableError).
    throw new FileChangedError(file.name, { cause: error });
  }
  if (buffer.byteLength !== file.size) {
    throw new FileChangedError(file.name);
  }
  return new Uint8Array(buffer);
}
