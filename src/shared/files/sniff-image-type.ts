/**
 * What kind of picture some bytes really are, from their first bytes rather than what they claim:
 * PNG, JPEG, GIF or WebP, the pictures a message may show. Anything else (an SVG, which can carry a
 * script, or a file named as a picture) is `undefined`.
 * @param bytes The bytes.
 * @returns Returns the picture's content type, or `undefined`.
 */
export function sniffImageType(bytes: Uint8Array): string | undefined {
  const starts: (...expected: ReadonlyArray<number>) => boolean = (...expected: ReadonlyArray<number>): boolean =>
    expected.every((value: number, index: number): boolean => bytes[index] === value);
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    return 'image/png';
  }
  if (starts(0xff, 0xd8, 0xff)) {
    return 'image/jpeg';
  }
  if (starts(0x47, 0x49, 0x46, 0x38)) {
    return 'image/gif';
  }
  const isRiff: boolean = starts(0x52, 0x49, 0x46, 0x46);
  const isWebp: boolean = bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  return isRiff && isWebp ? 'image/webp' : undefined;
}
