import { dockIconUrlSchema } from '@shared/dock/dock-icon-url-schema';

/**
 * Site icons are small; anything larger is not worth keeping in the database. A 192-pixel PNG, the
 * size docked apps look for, is usually 5 to 40 KB, and even a 512-pixel one fits.
 */
export const maximumIconBytes: number = 256 * 1024;

/**
 * Turns a downloaded site icon into a `data:` address, so it can be kept and shown without the
 * network. Refuses anything that is not an image, or is too large.
 * @param contentType The response's content type.
 * @param bytes The response's body.
 * @returns Returns the address, or `undefined` when the download is not a usable icon.
 */
export function toIconDataUrl(contentType: string | null, bytes: Uint8Array): string | undefined {
  const type: string = (contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!type.startsWith('image/') || bytes.byteLength === 0 || bytes.byteLength > maximumIconBytes) {
    return undefined;
  }
  const url: string = `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
  return dockIconUrlSchema.safeParse(url).success ? url : undefined;
}
