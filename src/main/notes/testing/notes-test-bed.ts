import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { OrbitEvent } from '@shared/events/orbit-event';

import { OrbitEvents } from '../../events/orbit-events';
import { EventPublisher } from '../../ipc/event-publisher';
import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import { AttachmentStore } from '../attachments/attachment-store';
import { NodeNoteFiles } from '../files/node-note-files';
import { notesMigrations } from '../notes-migrations';
import { todosMigrations } from '../../todos/todos-migrations';
import { NotesNotifier } from '../notes-notifier';
import { NotesService } from '../notes-service';
import { NoteStore } from '../storage/note-store';
import { NotebookStore } from '../storage/notebook-store';
import { NotesRowMapper } from '../storage/notes-row-mapper';
import { RevisionStore } from '../storage/revision-store';
import { FixedClock } from './fixed-clock';
import { MemoryBroadcaster } from './memory-broadcaster';

/**
 * The whole notes stack over an in-memory database and a throwaway folder, for tests. The to-dos'
 * tables are there too, since the attachment store counts the files to-dos use.
 */
export class NotesTestBed {
  public readonly clock: FixedClock = new FixedClock();
  public readonly broadcaster: MemoryBroadcaster = new MemoryBroadcaster();
  public readonly posted: Array<OrbitEvent> = [];
  public readonly files: NodeNoteFiles = new NodeNoteFiles();
  public readonly rows: NotesRowMapper = new NotesRowMapper();
  public readonly notes: NoteStore;
  public readonly notebooks: NotebookStore;
  public readonly revisions: RevisionStore;
  public readonly attachments: AttachmentStore;
  public readonly service: NotesService;

  private constructor(
    public readonly database: InProcessDatabase,
    public readonly folder: string,
  ) {
    const orbitEvents: OrbitEvents = new OrbitEvents((): void => undefined);
    orbitEvents.listen(undefined, (event: OrbitEvent): void => {
      this.posted.push(event);
    });
    this.notes = new NoteStore(database, this.rows);
    this.notebooks = new NotebookStore(database, this.rows);
    this.revisions = new RevisionStore(database, this.rows);
    this.attachments = new AttachmentStore(database, this.files, join(folder, 'attachments'), this.rows, this.clock);
    this.service = new NotesService(
      this.notes,
      this.notebooks,
      this.revisions,
      this.attachments,
      new NotesNotifier(new EventPublisher(this.broadcaster), orbitEvents),
      this.clock,
    );
  }

  public static async create(): Promise<NotesTestBed> {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...notesMigrations, ...todosMigrations]).migrate();
    return new NotesTestBed(database, await mkdtemp(join(tmpdir(), 'orbit-notes-')));
  }

  public async dispose(): Promise<void> {
    await this.database.close();
    await rm(this.folder, { recursive: true, force: true });
  }
}
