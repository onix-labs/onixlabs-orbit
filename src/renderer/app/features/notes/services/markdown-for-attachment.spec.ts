import type { Attachment } from '@shared/notes/attachment';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { describe, expect, it } from 'vitest';

import { markdownForAttachment } from './markdown-for-attachment';

function attachment(fileName: string, mediaType: string, extension: string): Attachment {
  const id: string = `${'d'.repeat(64)}.${extension}`;
  if (!isAttachmentId(id)) {
    throw new Error('Not an id.');
  }
  return { id, fileName, mediaType, size: 1 };
}

describe('markdownForAttachment', (): void => {
  it('shows a picture in place', (): void => {
    expect(markdownForAttachment(attachment('Chart.png', 'image/png', 'png'))).toBe(
      `![Chart](attachment:${'d'.repeat(64)}.png)`,
    );
  });

  it('links any other file, with a name that cannot break the link', (): void => {
    expect(markdownForAttachment(attachment('a](javascript:x)\n[b.pdf', 'application/pdf', 'pdf'))).toBe(
      `[a (javascript:x)  b.pdf](attachment:${'d'.repeat(64)}.pdf)`,
    );
  });
});
