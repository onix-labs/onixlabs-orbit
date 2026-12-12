import type { AttachmentId } from './attachment-id';

const pattern: RegExp = /^[0-9a-f]{64}\.[a-z0-9]{1,10}$/;

/**
 * Checks that a value has the shape of an attachment's id: 64 hex digits, a dot and a short
 * extension of lower-case letters and digits, so it can only ever name one file in one folder.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isAttachmentId(value: unknown): value is AttachmentId {
  return typeof value === 'string' && pattern.test(value);
}
