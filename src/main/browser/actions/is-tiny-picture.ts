/**
 * Whether a picture is a pixel or two across, as tracking pixels are, by the size a PNG or GIF
 * says it has. Other kinds are not judged.
 * @param bytes The picture.
 * @returns Returns `true` for a tiny PNG or GIF.
 */
export function isTinyPicture(bytes: Uint8Array): boolean {
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const isPng: boolean = bytes.byteLength >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50;
  const isGif: boolean = bytes.byteLength >= 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  if (isPng) {
    return view.getUint32(16) <= 2 || view.getUint32(20) <= 2;
  }
  if (isGif) {
    return view.getUint16(6, true) <= 2 || view.getUint16(8, true) <= 2;
  }
  return false;
}
