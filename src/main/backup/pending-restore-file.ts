import { readFile, rm, writeFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

import { backupNamePattern } from '@shared/backup/backup-name-pattern';
import * as z from 'zod';

import type { PendingRestore } from './pending-restore';

const pendingSchema: z.ZodType<PendingRestore> = z.object({
  folder: z.string().refine((folder: string): boolean => isAbsolute(folder)),
  folderRealPath: z.string().optional(),
  name: z.string().regex(backupNamePattern),
});

/**
 * The restore waiting for the next start, as a small file beside the database. It is taken (read
 * and deleted) before the restore runs, so a restore that fails is never tried again and again.
 */
export class PendingRestoreFile {
  public constructor(private readonly path: string) {}

  public async save(pending: PendingRestore): Promise<void> {
    await writeFile(this.path, JSON.stringify(pending));
  }

  public async take(): Promise<PendingRestore | undefined> {
    let text: string;
    try {
      text = await readFile(this.path, 'utf8');
    } catch {
      return undefined;
    }
    await rm(this.path, { force: true });
    try {
      const parsed: z.ZodSafeParseResult<PendingRestore> = pendingSchema.safeParse(JSON.parse(text));
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }
}
