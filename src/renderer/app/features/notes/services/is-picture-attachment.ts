import type { AttachmentId } from '@shared/notes/attachment-id';

const picture: RegExp = /\.(png|jpg|jpeg|gif|webp|svg|avif|bmp)$/;

/**
 * Whether an attachment is a picture, judged by its extension, so it can be shown in place.
 * @param id The attachment's id.
 * @returns Returns `true` for a picture.
 */
export function isPictureAttachment(id: AttachmentId): boolean {
  return picture.test(id);
}
