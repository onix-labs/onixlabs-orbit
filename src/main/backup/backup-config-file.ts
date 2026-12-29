import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

import { BackupFrequency } from '@shared/backup/backup-frequency';
import { backupLimits } from '@shared/backup/backup-limits';
import * as z from 'zod';

import type { BackupConfig } from './backup-config';
import type { StoredBackupConfig } from './stored-backup-config';

const optionalText: z.ZodType<string | undefined> = z.string().max(2000).optional();

const storedSchema: z.ZodType<StoredBackupConfig> = z.object({
  folder: z
    .string()
    .refine((folder: string): boolean => isAbsolute(folder))
    .optional(),
  folderRealPath: optionalText,
  frequency: z.enum(BackupFrequency).optional(),
  keep: z
    .number()
    .int()
    .refine((keep: number): boolean => backupLimits.keepChoices.includes(keep))
    .optional(),
  lastSucceededAt: optionalText,
  lastFailedAt: optionalText,
  lastError: optionalText,
  failuresInARow: z.number().int().nonnegative().optional(),
});

/**
 * The backup settings and record, as a small JSON file beside the database (not in it, so a
 * damaged database never loses the way to its backups). Written whole to a new file and moved into
 * place, so a crash mid-write leaves the old one. A file that doesn't pass its check falls back to
 * the defaults, field by field.
 */
export class BackupConfigFile {
  public static readonly defaults: BackupConfig = {
    folder: undefined,
    folderRealPath: undefined,
    frequency: BackupFrequency.Daily,
    keep: backupLimits.defaultKeep,
    lastSucceededAt: undefined,
    lastFailedAt: undefined,
    lastError: undefined,
    failuresInARow: 0,
  };

  public constructor(private readonly path: string) {}

  /** Read once at start, before anything else runs, so synchronous. */
  public read(): BackupConfig {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(this.path, 'utf8'));
    } catch {
      return BackupConfigFile.defaults;
    }
    const parsed: z.ZodSafeParseResult<StoredBackupConfig> = storedSchema.safeParse(raw);
    if (!parsed.success) {
      return BackupConfigFile.defaults;
    }
    const stored: StoredBackupConfig = parsed.data;
    return {
      folder: stored.folder,
      folderRealPath: stored.folder === undefined ? undefined : stored.folderRealPath,
      frequency: stored.frequency ?? BackupConfigFile.defaults.frequency,
      keep: stored.keep ?? BackupConfigFile.defaults.keep,
      lastSucceededAt: stored.lastSucceededAt,
      lastFailedAt: stored.lastFailedAt,
      lastError: stored.lastError,
      failuresInARow: stored.failuresInARow ?? 0,
    };
  }

  public async write(config: BackupConfig): Promise<void> {
    const temporary: string = `${this.path}.${randomUUID()}.partial`;
    await writeFile(temporary, JSON.stringify(config, undefined, 2));
    await rename(temporary, this.path);
  }
}
