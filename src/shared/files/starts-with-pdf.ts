/**
 * Whether some bytes are a PDF, by what they begin with rather than what they are called.
 * @param bytes The bytes.
 * @returns Returns `true` for a PDF.
 */
export function startsWithPdf(bytes: Uint8Array): boolean {
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}
