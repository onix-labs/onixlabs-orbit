import { join } from 'node:path';

import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { Migration } from '../storage/migration';
import { NotesActions } from './actions/notes-actions';
import { AttachmentStore } from './attachments/attachment-store';
import { ElectronNotesDialogs } from './dialogs/electron-notes-dialogs';
import { NoteExporter } from './export/note-exporter';
import { NodeNoteFiles } from './files/node-note-files';
import { NoteImporter } from './import/note-importer';
import { ZipArchive } from './import/zip-archive';
import { notesMigrations } from './notes-migrations';
import { NotesHandlers } from './notes-handlers';
import { NotesNotifier } from './notes-notifier';
import { NotesService } from './notes-service';
import { NotesTransfer } from './notes-transfer';
import { NoteStore } from './storage/note-store';
import { NotebookStore } from './storage/notebook-store';
import { NotesRowMapper } from './storage/notes-row-mapper';
import { RevisionStore } from './storage/revision-store';
import { SystemClock } from './system-clock';
import { TrashPurger } from './trash-purger';

/**
 * The notes part: Orbit keeps its own copy of every note in its database, with images as files
 * under the user's data (`notes/attachments`), and everything can be exported as plain files.
 */
export class NotesModule extends FeatureModule {
  public readonly name: string = 'notes';
  public readonly migrations: ReadonlyArray<Migration> = notesMigrations;

  private purger: TrashPurger | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const rows: NotesRowMapper = new NotesRowMapper();
    const clock: SystemClock = new SystemClock();
    const files: NodeNoteFiles = new NodeNoteFiles();
    const folder: string = join(context.userDataPath, 'notes');
    const notes: NoteStore = new NoteStore(context.database, rows);
    const notebooks: NotebookStore = new NotebookStore(context.database, rows);
    const attachments: AttachmentStore = new AttachmentStore(
      context.database,
      files,
      join(folder, 'attachments'),
      rows,
      clock,
    );
    const notifier: NotesNotifier = new NotesNotifier(context.events, context.orbitEvents);
    const service: NotesService = new NotesService(
      notes,
      notebooks,
      new RevisionStore(context.database, rows),
      attachments,
      notifier,
      clock,
    );
    const transfer: NotesTransfer = new NotesTransfer(
      new ElectronNotesDialogs(),
      files,
      new NoteImporter(files, notes, notebooks, attachments, clock),
      new NoteExporter(files, notes, notebooks, attachments, new NoteMarkdown()),
      new ZipArchive(files),
      service,
      notifier,
      join(folder, 'import'),
    );
    new NotesHandlers(service, transfer).register(context.ipc);
    new NotesActions(service).register(context.actions);
    this.purger = new TrashPurger(service, context.logger);
    this.purger.start();
    await Promise.resolve();
  }

  public override async stop(): Promise<void> {
    this.purger?.stop();
    await Promise.resolve();
  }
}
