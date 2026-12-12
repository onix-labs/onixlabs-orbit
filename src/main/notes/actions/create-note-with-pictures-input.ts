import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';

/**
 * A note made from a web page: Markdown whose pictures are written `![description](picture:<n>)`,
 * `n` counting from 0 through `pictures`.
 */
export interface CreateNoteWithPicturesInput {
  readonly title: string;
  readonly body: string;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly pictures: ReadonlyArray<AddAttachmentRequest>;
}
