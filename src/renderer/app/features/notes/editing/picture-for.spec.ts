import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { describe, expect, it } from 'vitest';

import type { NotePictures } from './note-pictures';
import { pictureFor } from './picture-for';
import { PictureStatus } from './picture-status';
import type { ShownPicture } from './shown-picture';

function idOf(value: string): AttachmentId {
  if (!isAttachmentId(value)) {
    throw new Error(`Not an attachment id: ${value}`);
  }
  return value;
}

const ready: AttachmentId = idOf(`${'a'.repeat(64)}.png`);
const gone: AttachmentId = idOf(`${'b'.repeat(64)}.jpg`);
const coming: AttachmentId = idOf(`${'c'.repeat(64)}.webp`);
const pdf: AttachmentId = idOf(`${'d'.repeat(64)}.pdf`);
const pictures: NotePictures = {
  urls: new Map<AttachmentId, string>([[ready, 'data:image/png;base64,AAAA']]),
  missing: new Set<AttachmentId>([gone]),
};

describe('pictureFor', (): void => {
  it('shows the note own pictures once they arrive, and says so while they are on their way', (): void => {
    expect(pictureFor(`attachment:${ready}`, 'Chart', pictures)).toEqual({
      source: `attachment:${ready}`,
      alt: 'Chart',
      status: PictureStatus.Ready,
      url: 'data:image/png;base64,AAAA',
    });
    expect(pictureFor(`attachment:${coming}`, '', pictures)?.status).toBe(PictureStatus.Loading);
  });

  it('marks a picture missing when the notes do not have it, or its address is not an attachment', (): void => {
    expect(pictureFor(`attachment:${gone}`, '', pictures)?.status).toBe(PictureStatus.Missing);
    expect(pictureFor('attachment:../../etc/passwd', '', pictures)?.status).toBe(PictureStatus.Missing);
  });

  it('shows data pictures as written, as the preview does', (): void => {
    const picture: ShownPicture | undefined = pictureFor('data:image/gif;base64,R0lG', 'Dot', pictures);
    expect(picture?.status).toBe(PictureStatus.Ready);
    expect(picture?.url).toBe('data:image/gif;base64,R0lG');
  });

  it('never loads a picture from the internet, nor draws a file that is not a picture', (): void => {
    expect(pictureFor('https://tracker.example/pixel.gif', '', pictures)).toBeUndefined();
    expect(pictureFor('http://tracker.example/pixel.gif', '', pictures)).toBeUndefined();
    expect(pictureFor('//tracker.example/pixel.gif', '', pictures)).toBeUndefined();
    expect(pictureFor('file:///etc/hosts', '', pictures)).toBeUndefined();
    expect(pictureFor(`attachment:${pdf}`, '', pictures)).toBeUndefined();
  });
});
