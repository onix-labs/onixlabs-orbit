import type { BackupEntry } from '@shared/backup/backup-entry';

import { RecoveryAnswer } from './recovery-answer';
import { RecoveryPrompt } from './recovery-prompt';

/**
 * A {@link RecoveryPrompt} that answers by itself, for the end-to-end tests (which can't press a
 * native message box's buttons) and the unit tests. Only used unpackaged.
 */
export class ScriptedRecoveryPrompt extends RecoveryPrompt {
  public readonly asked: Array<BackupEntry | undefined> = [];
  public readonly failures: Array<string> = [];

  public constructor(private readonly answer: RecoveryAnswer) {
    super();
  }

  public async ask(newest: BackupEntry | undefined): Promise<RecoveryAnswer> {
    this.asked.push(newest);
    if (this.answer === RecoveryAnswer.Restore && newest === undefined) {
      return Promise.resolve(RecoveryAnswer.Quit);
    }
    return Promise.resolve(this.answer);
  }

  public async tellRestoreFailed(reason: string): Promise<void> {
    this.failures.push(reason);
    await Promise.resolve();
  }
}
