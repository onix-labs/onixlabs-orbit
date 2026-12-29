import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { addAttachmentRequestSchema } from '@shared/notes/add-attachment-request-schema';
import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { Note } from '@shared/notes/note';
import { noteLimits } from '@shared/notes/note-limits';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ActionRegistry } from '../../actions/action-registry';
import { NotesError } from '../notes-error';
import type { NotesService } from '../notes-service';
import type { CreateNoteWithPicturesInput } from './create-note-with-pictures-input';

/** The most pictures one note brings. */
const mostPictures: number = 40;

const pictureReference: RegExp = /!\[((?:\\.|[^\]\\\n])*)\]\(picture:(\d{1,2})\)/g;

const input: ZodType<CreateNoteWithPicturesInput> = z.strictObject({
  title: z.string().max(noteLimits.titleLength),
  body: z.string().max(noteLimits.bodyLength).describe('Markdown; picture n is written ![description](picture:n).'),
  tags: z.array(z.string().max(noteLimits.tagLength)).max(noteLimits.tagCount).optional(),
  pictures: z.array(addAttachmentRequestSchema).max(mostPictures).describe('Each picture as a base64 data: address.'),
});

/**
 * `notes.create-note-with-pictures`: a note with its pictures kept beside it, so it reads the same
 * with the network off. Each picture must be an image `data:` address (anything else is refused by
 * the attachment store); one that can't be kept is left out of the note, never pointed at the web.
 * The browser's Save to Notes uses it; it is an ordinary change for agents, like `notes.create-note`.
 */
export class NoteWithPicturesAction {
  public constructor(private readonly service: NotesService) {}

  public register(actions: ActionRegistry): void {
    actions.register<CreateNoteWithPicturesInput, Note>({
      name: 'notes.create-note-with-pictures',
      part: OrbitPartName.Notes,
      title: 'Create note with pictures',
      description:
        'Creates a note from Markdown with pictures kept inside Orbit, such as a saved web page. Each picture is an ' +
        'image data: address, written in the text as ![description](picture:n), n counting from 0. For a note without ' +
        'pictures use notes.create-note. Answers the new note.',
      effect: ActionEffect.Change,
      input,
      run: async (request: CreateNoteWithPicturesInput): Promise<Note> => this.create(request),
    });
  }

  private async create(request: CreateNoteWithPicturesInput): Promise<Note> {
    const kept: Array<AttachmentId | undefined> = [];
    for (const picture of request.pictures) {
      kept.push(await this.keep(picture));
    }
    const body: string = request.body.replace(
      pictureReference,
      (_whole: string, description: string, index: string): string => {
        const id: AttachmentId | undefined = kept[Number(index)];
        return id === undefined ? '' : `![${description}](attachment:${id})`;
      },
    );
    return this.service.createNote({ title: request.title, body, tags: request.tags });
  }

  private async keep(picture: AddAttachmentRequest): Promise<AttachmentId | undefined> {
    try {
      return (await this.service.addAttachment(picture)).id;
    } catch (error: unknown) {
      if (error instanceof NotesError) {
        return undefined;
      }
      throw error;
    }
  }
}
