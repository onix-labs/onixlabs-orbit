import type { AttachmentId } from './attachment-id';

const pattern: RegExp = /^[0-9a-f]{64}\.(png|jpg|jpeg|gif|webp|svg|avif|bmp)$/;

/**
 * Checks that a value has the shape of an attachment's id (64 hex digits, a dot and an image extension).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isAttachmentId(value: unknown): value is AttachmentId {
  return typeof value === 'string' && pattern.test(value);
}
