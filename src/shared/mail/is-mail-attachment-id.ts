import type { MailAttachmentId } from './mail-attachment-id';

// Gmail's attachment ids run to several hundred characters, longer than other ids.
const attachmentIdPattern: RegExp = /^[\x21-\x7e]{1,4096}$/;

/**
 * Checks that a value has the shape of an attachment id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isMailAttachmentId(value: unknown): value is MailAttachmentId {
  return typeof value === 'string' && attachmentIdPattern.test(value);
}
