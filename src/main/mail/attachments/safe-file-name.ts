/**
 * Makes an attachment's name safe to write in the Downloads folder: no folders, no characters the
 * file system reserves, no hidden or empty names, and not too long.
 * @param name The name the sender gave (untrusted).
 * @returns Returns a safe name.
 */
export function safeFileName(name: string): string {
  const cleaned: string = name
    .replace(/[\\/]/g, '_')
    .replace(/[\x00-\x1f\x7f<>:"|?*]/g, '')
    .replace(/^[.\s]+/, '')
    .trim();
  const limited: string = cleaned.length > 180 ? cleaned.slice(cleaned.length - 180) : cleaned;
  return limited === '' ? 'attachment' : limited;
}
