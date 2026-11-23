import type { BackupEntry } from '@shared/backup/backup-entry';

import type { RecoveryAnswer } from './recovery-answer';

/**
 * Tells the user their database is damaged, before any window opens, and asks what to do.
 */
export abstract class RecoveryPrompt {
  /**
   * @param newest The newest backup SQLite can read, or `undefined` when there is none.
   * @returns Returns the choice: restoring is offered only with a backup, starting afresh only without.
   */
  public abstract ask(newest: BackupEntry | undefined): Promise<RecoveryAnswer>;

  /** Says a restore asked for last time could not be done, and that nothing was changed. */
  public abstract tellRestoreFailed(reason: string): Promise<void>;
}
