import { randomUUID } from 'node:crypto';
import type { Stats } from 'node:fs';
import { lstat, mkdir, readdir, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { isInsideFolder } from '../files/is-inside-folder';
import { NotesError } from '../notes-error';

/**
 * The plain-file copy's folder, written so that nothing in it can send a write anywhere else: the
 * folder must still be where it really was when Orbit made it, every folder on the way to a file
 * must be a plain folder (never a link), a link where a file goes is left alone, and each file is
 * written whole to a new name and then moved into place.
 */
export class MirrorFolder {
  public constructor(
    private readonly root: string,
    private readonly realPath: string,
  ) {}

  /** Checks the folder is still the one Orbit made, not a link swapped in for it. */
  public async check(): Promise<void> {
    const stats: Stats | undefined = await this.statOf(this.root);
    if (stats?.isDirectory() !== true) {
      throw new NotesError('The notes folder is missing or has been replaced by a link. Choose a folder again.');
    }
    if ((await realpath(this.root)) !== this.realPath) {
      throw new NotesError('The notes folder has been replaced by a link to somewhere else. Choose a folder again.');
    }
  }

  /**
   * @param path The file's path inside the folder, a name per step.
   * @param data What to write.
   */
  public async write(path: ReadonlyArray<string>, data: Uint8Array | string): Promise<void> {
    const target: string = this.resolve(path);
    let folder: string = this.root;
    for (const step of path.slice(0, -1)) {
      folder = join(folder, step);
      const stats: Stats | undefined = await this.statOf(folder);
      if (stats === undefined) {
        await mkdir(folder);
      } else if (!stats.isDirectory()) {
        throw new NotesError(`Orbit did not write into ${step}: it is a link or a file, not a folder.`);
      }
    }
    const existing: Stats | undefined = await this.statOf(target);
    if (existing !== undefined && !existing.isFile()) {
      throw new NotesError(`Orbit did not write ${path.join('/')}: something that is not a plain file is there.`);
    }
    const temporary: string = join(folder, `.orbit-${randomUUID()}.partial`);
    try {
      await writeFile(temporary, data, { flag: 'wx' });
      await rename(temporary, target);
    } catch (error: unknown) {
      await rm(temporary, { force: true });
      throw error;
    }
  }

  /** Whether a plain file is at the path. */
  public async has(path: ReadonlyArray<string>): Promise<boolean> {
    return (await this.statOf(this.resolve(path)))?.isFile() === true;
  }

  /**
   * Removes a file Orbit wrote, and then any folders it leaves empty. A link or a folder at the
   * path is left alone.
   */
  public async remove(path: ReadonlyArray<string>): Promise<void> {
    const target: string = this.resolve(path);
    if ((await this.statOf(target))?.isFile() === true) {
      await rm(target);
    }
    for (let depth: number = path.length - 1; depth > 0; depth--) {
      const folder: string = this.resolve(path.slice(0, depth));
      const stats: Stats | undefined = await this.statOf(folder);
      if (stats?.isDirectory() !== true || (await readdir(folder)).length > 0) {
        return;
      }
      await rmdir(folder);
    }
  }

  private resolve(path: ReadonlyArray<string>): string {
    const relative: string = path.join('/');
    if (
      path.length === 0 ||
      path.some((step: string): boolean => step === '' || step === '.' || step === '..' || /[/\\\0]/.test(step))
    ) {
      throw new NotesError('Not a path inside the notes folder.');
    }
    if (!isInsideFolder(this.root, relative)) {
      throw new NotesError('Not a path inside the notes folder.');
    }
    return join(this.root, ...path);
  }

  private async statOf(path: string): Promise<Stats | undefined> {
    try {
      return await lstat(path);
    } catch {
      return undefined;
    }
  }
}
