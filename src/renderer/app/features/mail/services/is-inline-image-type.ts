/**
 * Whether a file is a picture that can go inside a message: PNG, JPEG, GIF or WebP. An SVG can
 * carry a script, so it goes as a file instead.
 * @param contentType The file's type.
 * @returns Returns `true` when it can.
 */
export function isInlineImageType(contentType: string): boolean {
  return /^image\/(png|jpeg|gif|webp)$/.test(contentType);
}
