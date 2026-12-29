import { randomUUID } from 'node:crypto';
import { constants, type Dirent, type Stats } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { BackupEntry } from '@shared/backup/backup-entry';
import { backupNamePattern } from '@shared/backup/backup-name-pattern';
import * as z from 'zod';

import { BackupError } from './backup-error';
import { parseBackupFileName } from './parse-backup-file-name';
import type { ParsedBackupName } from './parsed-backup-name';

/** Files kept beside the notes are named by their SHA-256, so one copy serves every backup. */
const keptFilePattern: RegExp = /^[0-9a-f]{64}\.[a-z0-9]{1,10}$/;
const manifestSchema: z.ZodType<ReadonlyArray<string>> = z.array(z.string().regex(keptFilePattern));

/**
 * A folder of backups. Each backup is one SQLite file with a name Orbit gives it (and nothing else
 * in the folder is ever listed, restored from or deleted), and a small list beside it of the note
 * pictures and files it needs. Those are kept once, in `attachments`, for every backup.
 *
 * The folder is pinned to where it really was when chosen: if it is later swapped for a link to
 * somewhere else, nothing is written to it. Links inside it are never followed.
 */
export class BackupFolder {
  /**
   * @param path The folder.
   * @param expectedRealPath Where the folder really is, as resolved when the user chose it, or
   * `undefined` to take it as it is (Orbit's own folder).
   */
  public constructor(
    public readonly path: string,
    private readonly expectedRealPath: string | undefined,
  ) {}

  private get poolPath(): string {
    return join(this.path, 'attachments');
  }

  /** Makes the folder if it isn't there, and checks it is still the folder the user chose. */
  public async prepare(): Promise<void> {
    await mkdir(this.path, { recursive: true });
    const real: string = await realpath(this.path);
    if (this.expectedRealPath !== undefined && real !== this.expectedRealPath) {
      throw new BackupError(
        'The backup folder has been replaced by a link to somewhere else, so Orbit is not writing to it. Choose the folder again.',
      );
    }
    await this.requirePlainFolder(this.poolPath, true);
  }

  /** The backups in the folder, newest first. */
  public async list(): Promise<ReadonlyArray<BackupEntry>> {
    let entries: ReadonlyArray<Dirent>;
    try {
      entries = await readdir(this.path, { withFileTypes: true });
    } catch {
      return [];
    }
    const found: Array<BackupEntry> = [];
    for (const entry of entries) {
      const parsed: ParsedBackupName | undefined = entry.isFile() ? parseBackupFileName(entry.name) : undefined;
      if (parsed !== undefined) {
        const stats: Stats = await lstat(join(this.path, entry.name));
        found.push({ name: entry.name, createdAt: parsed.createdAt, reason: parsed.reason, size: stats.size });
      }
    }
    return found.sort((left: BackupEntry, right: BackupEntry): number => right.createdAt.localeCompare(left.createdAt));
  }

  /**
   * The path of one backup, checked: only a name Orbit gives its backups, and only a plain file.
   * @param name The backup's name.
   * @returns Returns its path.
   */
  public async pathOf(name: string): Promise<string> {
    if (!backupNamePattern.test(name)) {
      throw new BackupError('That is not one of Orbit’s backups.');
    }
    const path: string = join(this.path, name);
    const stats: Stats | undefined = await this.statOf(path);
    if (stats?.isFile() !== true) {
      throw new BackupError('That backup is not there any more.');
    }
    return path;
  }

  /** A path for a backup being written, which only becomes a backup once it is complete. */
  public temporaryPath(): string {
    return join(this.path, `.orbit-backup-${randomUUID()}.partial`);
  }

  /**
   * Turns a complete temporary file into a backup, with the list of kept files it needs.
   * @param temporary The file from {@link temporaryPath}.
   * @param name The backup's name.
   * @param keptFiles The names of the note files it needs, already in the folder.
   */
  public async commit(temporary: string, name: string, keptFiles: ReadonlyArray<string>): Promise<void> {
    if (!backupNamePattern.test(name)) {
      throw new BackupError('That is not a name for a backup.');
    }
    const target: string = join(this.path, name);
    if ((await this.statOf(target)) !== undefined) {
      throw new BackupError('A backup with that name is there already.');
    }
    await writeFile(this.manifestPathOf(name), JSON.stringify(keptFiles), { flag: 'wx' });
    await rename(temporary, target);
  }

  /** Removes a file this folder made, quietly when it isn't there. */
  public async discard(path: string): Promise<void> {
    await rm(path, { force: true });
  }

  /**
   * Copies the note files a backup needs into the folder, skipping those already there.
   * @param source The folder of note files.
   * @returns Returns the names of every kept file the backup needs.
   */
  public async keepFiles(source: string): Promise<ReadonlyArray<string>> {
    let entries: ReadonlyArray<Dirent>;
    try {
      entries = await readdir(source, { withFileTypes: true });
    } catch {
      return [];
    }
    const names: Array<string> = [];
    for (const entry of entries) {
      if (entry.isFile() && keptFilePattern.test(entry.name)) {
        await this.copyIfMissing(join(source, entry.name), join(this.poolPath, entry.name));
        names.push(entry.name);
      }
    }
    return names;
  }

  /**
   * Puts back the note files a backup needs that are missing from `destination`. Files already
   * there are left alone: a name is its content's hash, so they are the same.
   */
  public async restoreFiles(name: string, destination: string): Promise<number> {
    const kept: ReadonlyArray<string> = (await this.manifestOf(name)) ?? (await this.poolNames());
    await this.requirePlainFolder(destination, true);
    let restored: number = 0;
    for (const file of kept) {
      const from: string = join(this.poolPath, file);
      const stats: Stats | undefined = await this.statOf(from);
      if (stats?.isFile() === true && (await this.copyIfMissing(from, join(destination, file)))) {
        restored++;
      }
    }
    return restored;
  }

  /**
   * Deletes the oldest backups beyond `keep`, then the kept files no remaining backup needs.
   * @returns Returns how many backups went.
   */
  public async prune(keep: number): Promise<number> {
    const backups: ReadonlyArray<BackupEntry> = await this.list();
    const going: ReadonlyArray<BackupEntry> = backups.slice(keep);
    for (const backup of going) {
      await rm(join(this.path, backup.name), { force: true });
      await rm(this.manifestPathOf(backup.name), { force: true });
    }
    await this.pruneFiles(backups.slice(0, keep));
    return going.length;
  }

  private async pruneFiles(remaining: ReadonlyArray<BackupEntry>): Promise<void> {
    const needed: Set<string> = new Set<string>();
    for (const backup of remaining) {
      const kept: ReadonlyArray<string> | undefined = await this.manifestOf(backup.name);
      if (kept === undefined) {
        // A backup without its list may need anything, so nothing is removed.
        return;
      }
      for (const file of kept) {
        needed.add(file);
      }
    }
    for (const file of await this.poolNames()) {
      if (!needed.has(file)) {
        await rm(join(this.poolPath, file), { force: true });
      }
    }
  }

  private async manifestOf(name: string): Promise<ReadonlyArray<string> | undefined> {
    const path: string = this.manifestPathOf(name);
    const stats: Stats | undefined = await this.statOf(path);
    if (stats?.isFile() !== true) {
      return undefined;
    }
    try {
      const parsed: z.ZodSafeParseResult<ReadonlyArray<string>> = manifestSchema.safeParse(
        JSON.parse(await readFile(path, 'utf8')),
      );
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }

  private async poolNames(): Promise<ReadonlyArray<string>> {
    try {
      const entries: ReadonlyArray<Dirent> = await readdir(this.poolPath, { withFileTypes: true });
      return entries
        .filter((entry: Dirent): boolean => entry.isFile() && keptFilePattern.test(entry.name))
        .map((entry: Dirent): string => entry.name);
    } catch {
      return [];
    }
  }

  private manifestPathOf(name: string): string {
    return join(this.path, `${name}.json`);
  }

  /** Copies a file unless something (a file, or a link planted there) already has the name. */
  private async copyIfMissing(from: string, to: string): Promise<boolean> {
    if ((await this.statOf(to)) !== undefined) {
      return false;
    }
    await copyFile(from, to, constants.COPYFILE_EXCL);
    return true;
  }

  private async requirePlainFolder(path: string, create: boolean): Promise<void> {
    if (create) {
      await mkdir(path, { recursive: true });
    }
    const stats: Stats | undefined = await this.statOf(path);
    if (stats?.isDirectory() !== true) {
      throw new BackupError('A folder Orbit keeps note files in has been replaced by a link, so Orbit left it alone.');
    }
  }

  private async statOf(path: string): Promise<Stats | undefined> {
    try {
      return await lstat(path);
    } catch {
      return undefined;
    }
  }
}
