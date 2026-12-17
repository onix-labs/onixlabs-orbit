import { join } from 'node:path';

import { MenuCommand } from '@shared/menus/menu-command';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import { ElectronAttachmentViewer } from '../files/electron-attachment-viewer';
import { ShellFileOpener } from '../files/shell-file-opener';
import { XattrFileQuarantine } from '../security/xattr-file-quarantine';
import { AppMenuSection } from '../menus/app-menu-section';
import type { Migration } from '../storage/migration';
import { NoteWithPicturesAction } from './actions/note-with-pictures-action';
import { NotesActions } from './actions/notes-actions';
import { AttachmentHandlers } from './attachments/attachment-handlers';
import { AttachmentOpener } from './attachments/attachment-opener';
import { AttachmentStore } from './attachments/attachment-store';
import { ElectronAttachmentChooser } from './attachments/electron-attachment-chooser';
import { ElectronAttachmentSavePicker } from './attachments/electron-attachment-save-picker';
import { NoteSharedAttachments } from './attachments/note-shared-attachments';
import { ElectronNotesDialogs } from './dialogs/electron-notes-dialogs';
import { NoteExporter } from './export/note-exporter';
import { NodeNoteFiles } from './files/node-note-files';
import { AppleNotesImporter } from './import/apple/apple-notes-importer';
import { OsascriptNotesScriptRunner } from './import/apple/osascript-notes-script-runner';
import { EvernoteImporter } from './import/evernote/evernote-importer';
import { NoteImporter } from './import/note-importer';
import { ZipArchive } from './import/zip-archive';
import { notesMigrations } from './notes-migrations';
import { ElectronNotePrinter } from './printing/electron-note-printer';
import { NotesHandlers } from './notes-handlers';
import { MirrorStore } from './mirror/mirror-store';
import { NotesMirror } from './mirror/notes-mirror';
import { NotesMirrorHandlers } from './mirror/notes-mirror-handlers';
import { NotesNotifier } from './notes-notifier';
import { NotesService } from './notes-service';
import { NotesTransfer } from './notes-transfer';
import { NoteStore } from './storage/note-store';
import { NotebookStore } from './storage/notebook-store';
import { NotesRowMapper } from './storage/notes-row-mapper';
import { RevisionStore } from './storage/revision-store';
import { SystemClock } from './system-clock';
import { NoteTemplateHandlers } from './templates/note-template-handlers';
import { DailyNotes } from './templates/daily-notes';
import { NoteTemplates } from './templates/note-templates';
import { DailyNoteStore } from './storage/daily-note-store';
import { TemplateStore } from './storage/template-store';
import { TrashPurger } from './trash-purger';

/**
 * The notes part: Orbit keeps its own copy of every note in its database, with pictures and other
 * attached files under the user's data (`notes/attachments`, which to-dos' files share), and
 * everything can be exported as plain files, or kept in step as plain files in a folder the user
 * chooses.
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
    const dialogs: ElectronNotesDialogs = new ElectronNotesDialogs();
    const transfer: NotesTransfer = new NotesTransfer(
      dialogs,
      files,
      new NoteImporter(files, notes, notebooks, attachments, clock),
      new EvernoteImporter(files, notes, notebooks, attachments, clock),
      new AppleNotesImporter(process.platform, new OsascriptNotesScriptRunner(), notes, notebooks, attachments, clock),
      new NoteExporter(
        files,
        notes,
        notebooks,
        attachments,
        new NoteMarkdown(),
        new ElectronNotePrinter(files, join(folder, 'print')),
      ),
      new ZipArchive(files),
      service,
      notifier,
      join(folder, 'import'),
    );
    new NotesHandlers(service, transfer).register(context.ipc);
    const templateStore: TemplateStore = new TemplateStore(context.database, rows);
    const templates: NoteTemplates = new NoteTemplates(templateStore, service, clock);
    new NoteTemplateHandlers(
      templates,
      new DailyNotes(new DailyNoteStore(context.database, rows), templateStore, templates, service, clock),
    ).register(context.ipc);
    context.menu.add({
      section: AppMenuSection.File,
      label: 'Today’s Note',
      accelerator: 'CmdOrCtrl+Shift+D',
      command: MenuCommand.TodaysNote,
    });
    new NotesActions(service).register(context.actions);
    new NoteWithPicturesAction(service).register(context.actions);
    const quarantine: XattrFileQuarantine = new XattrFileQuarantine(process.platform, context.logger);
    const opener: AttachmentOpener = new AttachmentOpener(
      attachments,
      files,
      new ElectronAttachmentViewer(),
      new ShellFileOpener(),
      quarantine,
    );
    const shared: NoteSharedAttachments = new NoteSharedAttachments(
      attachments,
      opener,
      new ElectronAttachmentChooser(),
      new ElectronAttachmentSavePicker(),
      files,
      quarantine,
    );
    new AttachmentHandlers(attachments, opener, shared).register(context.ipc);
    // The to-dos part attaches files to the same store, so one clean-up and one backup cover both.
    context.attachments.provide(shared);
    const mirror: NotesMirror = new NotesMirror(
      new MirrorStore(context.database),
      notes,
      notebooks,
      attachments,
      clock,
    );
    notifier.listen((): void => {
      mirror.changed();
    });
    new NotesMirrorHandlers(mirror, dialogs, context.events).register(context.ipc);
    // Catches up with anything the copy missed: changes while it failed, or a restored backup.
    mirror.changed();
    this.purger = new TrashPurger(service, context.logger);
    this.purger.start();
    await Promise.resolve();
  }

  public override async stop(): Promise<void> {
    this.purger?.stop();
    await Promise.resolve();
  }
}
