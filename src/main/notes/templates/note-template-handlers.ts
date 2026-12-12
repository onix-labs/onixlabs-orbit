import { createFromTemplateContract } from '@shared/ipc/contracts/create-from-template-contract';
import { deleteTemplateContract } from '@shared/ipc/contracts/delete-template-contract';
import { listTemplatesContract } from '@shared/ipc/contracts/list-templates-contract';
import { saveTemplateContract } from '@shared/ipc/contracts/save-template-contract';
import type { CreateFromTemplateRequest } from '@shared/notes/create-from-template-request';
import type { Note } from '@shared/notes/note';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { SaveTemplateRequest } from '@shared/notes/save-template-request';
import type { TemplateRequest } from '@shared/notes/template-request';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { NoteTemplates } from './note-templates';

/**
 * Answers the windows' requests about note templates.
 */
export class NoteTemplateHandlers {
  public constructor(private readonly templates: NoteTemplates) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listTemplatesContract, async (): Promise<ReadonlyArray<NoteTemplate>> => this.templates.list());
    registry.handle(saveTemplateContract, async (request: SaveTemplateRequest): Promise<NoteTemplate> =>
      this.templates.save(request.noteId, request.name),
    );
    registry.handle(deleteTemplateContract, async (request: TemplateRequest): Promise<boolean> =>
      this.templates.delete(request.id),
    );
    registry.handle(createFromTemplateContract, async (request: CreateFromTemplateRequest): Promise<Note> =>
      this.templates.createFrom(request.templateId, request.notebookId),
    );
  }
}
