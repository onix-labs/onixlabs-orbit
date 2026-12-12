import type { InlineImage } from '@shared/mail/inline-image';
import { sniffImageType } from '@shared/files/sniff-image-type';

import type { InlinePart } from '../providers/inline-part';
import { inlinePictureLimits } from '../providers/inline-picture-limits';

/**
 * A message's own pictures as `data:` addresses, keeping only what the bytes really are: a PNG,
 * JPEG, GIF or WebP, never an SVG (which can carry a script) or a file that only claims to be a
 * picture; and only so many, each and all together no bigger than the limits.
 * @param parts The pictures, as the service gave them.
 * @returns Returns those that may show.
 */
export function toInlineImages(parts: ReadonlyArray<InlinePart>): ReadonlyArray<InlineImage> {
  const pictures: Array<InlineImage> = [];
  let total: number = 0;
  for (const part of parts.slice(0, inlinePictureLimits.count)) {
    const type: string | undefined = sniffImageType(part.bytes);
    const size: number = part.bytes.length;
    const contentId: string = part.contentId.trim();
    if (
      type === undefined ||
      contentId === '' ||
      size > inlinePictureLimits.eachBytes ||
      total + size > inlinePictureLimits.totalBytes
    ) {
      continue;
    }
    total += size;
    pictures.push({
      contentId: contentId.slice(0, 256),
      dataUrl: `data:${type};base64,${Buffer.from(part.bytes).toString('base64')}`,
    });
  }
  return pictures;
}
