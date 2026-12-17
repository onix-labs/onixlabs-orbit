import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { OrbitEvents } from '../../events/orbit-events';
import { EventPublisher } from '../../ipc/event-publisher';
import type { LogEntry } from '../../logging/log-entry';
import { AttachmentStore } from '../../notes/attachments/attachment-store';
import { NodeNoteFiles } from '../../notes/files/node-note-files';
import { notesMigrations } from '../../notes/notes-migrations';
import { todosMigrations } from '../../todos/todos-migrations';
import { NotesNotifier } from '../../notes/notes-notifier';
import { NotesService } from '../../notes/notes-service';
import { NoteStore } from '../../notes/storage/note-store';
import { NotebookStore } from '../../notes/storage/notebook-store';
import { NotesRowMapper } from '../../notes/storage/notes-row-mapper';
import { RevisionStore } from '../../notes/storage/revision-store';
import { FixedClock } from '../../notes/testing/fixed-clock';
import { MemoryBroadcaster } from '../../notes/testing/memory-broadcaster';
import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { AppRestarter } from '../app-restarter';
import { BackupAlerts } from '../backup-alerts';
import { BackupConfigFile } from '../backup-config-file';
import { BackupService } from '../backup-service';
import type { DataPaths } from '../data-paths';
import { dataPathsIn } from '../data-paths-in';
import { PendingRestoreFile } from '../pending-restore-file';
import { SqliteFileInspector } from '../sqlite-file-inspector';

/** Counts restarts instead of restarting. */
export class CountingRestarter extends AppRestarter {
  public restarts: number = 0;

  public restart(): void {
    this.restarts++;
  }
}

/** Keeps the alerts instead of showing them. */
export class KeptAlerts extends BackupAlerts {
  public readonly messages: Array<string> = [];

  public failing(message: string): void {
    this.messages.push(message);
  }
}

/**
 * A data folder with a real database file, the notes over it and backing up, for tests.
 */
export class BackupTestRig {
  public readonly paths: DataPaths;
  public readonly clock: FixedClock = new FixedClock('2026-11-22T09:00:00.000Z');
  public readonly inspector: SqliteFileInspector = new SqliteFileInspector();
  public readonly restarter: CountingRestarter = new CountingRestarter();
  public readonly alerts: KeptAlerts = new KeptAlerts();
  public readonly log: Array<LogEntry> = [];
  public readonly pending: PendingRestoreFile;
  public database: InProcessDatabase;
  public notes: NotesService;
  public backups: BackupService;

  private constructor(public readonly folder: string) {
    this.paths = dataPathsIn(join(folder, 'Orbit'));
    this.pending = new PendingRestoreFile(this.paths.pendingRestorePath);
    this.database = new InProcessDatabase(':memory:');
    this.notes = this.notesOver(this.database);
    this.backups = this.backupsOver(this.database);
  }

  public static async create(): Promise<BackupTestRig> {
    const rig: BackupTestRig = new BackupTestRig(await mkdtemp(join(tmpdir(), 'orbit-backup-')));
    await new NodeNoteFiles().makeFolder(rig.paths.attachmentsFolder);
    await rig.open();
    return rig;
  }

  /** Opens (or reopens, as a start does) the database file and migrates it. */
  public async open(): Promise<void> {
    this.database = new InProcessDatabase(this.paths.databasePath);
    await new Migrator(this.database, [...orbitMigrations, ...notesMigrations, ...todosMigrations]).migrate();
    this.notes = this.notesOver(this.database);
    this.backups = this.backupsOver(this.database);
  }

  public async close(): Promise<void> {
    await this.database.close();
  }

  public async dispose(): Promise<void> {
    try {
      await this.database.close();
    } catch {
      // Already closed.
    }
    await rm(this.folder, { recursive: true, force: true });
  }

  private notesOver(database: InProcessDatabase): NotesService {
    const rows: NotesRowMapper = new NotesRowMapper();
    const orbitEvents: OrbitEvents = new OrbitEvents((): void => undefined);
    return new NotesService(
      new NoteStore(database, rows),
      new NotebookStore(database, rows),
      new RevisionStore(database, rows),
      new AttachmentStore(database, new NodeNoteFiles(), this.paths.attachmentsFolder, rows, this.clock),
      new NotesNotifier(new EventPublisher(new MemoryBroadcaster()), orbitEvents),
      this.clock,
    );
  }

  private backupsOver(database: InProcessDatabase): BackupService {
    return new BackupService(
      database,
      this.paths,
      new BackupConfigFile(this.paths.configPath),
      this.inspector,
      this.pending,
      this.restarter,
      this.alerts,
      createSilentLogger(this.log),
      (): Date => this.clock.now(),
    );
  }
}
