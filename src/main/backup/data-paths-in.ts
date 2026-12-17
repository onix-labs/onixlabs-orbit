import { join } from 'node:path';

import type { DataPaths } from './data-paths';

/**
 * The data paths inside Orbit's data folder.
 * @param userDataPath Orbit's data folder.
 * @returns Returns the paths.
 */
export function dataPathsIn(userDataPath: string): DataPaths {
  return {
    databasePath: join(userDataPath, 'orbit.sqlite'),
    // Where the notes part keeps them (`NotesModule`), for to-dos too.
    attachmentsFolder: join(userDataPath, 'notes', 'attachments'),
    defaultBackupFolder: join(userDataPath, 'Backups'),
    damagedFolder: join(userDataPath, 'Damaged data'),
    configPath: join(userDataPath, 'backup.json'),
    pendingRestorePath: join(userDataPath, 'restore-pending.json'),
  };
}
