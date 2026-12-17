import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { attachmentScheme } from '@shared/notes/markdown/attachment-scheme';

import { isPictureAttachment } from '../services/is-picture-attachment';
import type { NotePictures } from './note-pictures';
import { PictureStatus } from './picture-status';
import type { ShownPicture } from './shown-picture';

/**
 * What the editor shows for a Markdown picture. The note's own pictures (`attachment:<id>`) and
 * `data:image/` ones show, as in the preview. Anything else, a picture from the internet above all,
 * is never fetched: loading it would tell that site the note was opened, so its Markdown stays as
 * written (the preview loads such pictures only when asked).
 * @param source The address as written.
 * @param alt The picture's description.
 * @param pictures The note's pictures, as far as they are known.
 * @returns Returns the picture, or `undefined` when it is not shown in the editor.
 */
export function pictureFor(source: string, alt: string, pictures: NotePictures): ShownPicture | undefined {
  if (source.startsWith(attachmentScheme)) {
    const id: string = source.slice(attachmentScheme.length);
    if (!isAttachmentId(id)) {
      return { source, alt, status: PictureStatus.Missing, url: undefined };
    }
    if (!isPictureAttachment(id)) {
      return undefined;
    }
    const url: string | undefined = pictures.urls.get(id);
    if (url !== undefined) {
      return { source, alt, status: PictureStatus.Ready, url };
    }
    return {
      source,
      alt,
      status: pictures.missing.has(id) ? PictureStatus.Missing : PictureStatus.Loading,
      url: undefined,
    };
  }
  if (/^data:image\//i.test(source)) {
    return { source, alt, status: PictureStatus.Ready, url: source };
  }
  return undefined;
}
