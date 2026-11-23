import type { BackupEntry } from '@shared/backup/backup-entry';
import { dialog, type MessageBoxReturnValue } from 'electron';

import { RecoveryAnswer } from './recovery-answer';
import { RecoveryPrompt } from './recovery-prompt';

/**
 * {@link RecoveryPrompt} over Electron's message box. No window is open yet, so it stands alone.
 * Quitting is the default and the cancel choice, so pressing Return or Escape changes nothing.
 */
export class ElectronRecoveryPrompt extends RecoveryPrompt {
  public async ask(newest: BackupEntry | undefined): Promise<RecoveryAnswer> {
    const damaged: string =
      'The file that holds your notes, to-dos and settings is damaged. Orbit moves it to the “Damaged data” folder in its data folder rather than deleting it.';
    if (newest !== undefined) {
      const when: string = new Date(newest.createdAt).toLocaleString();
      const result: MessageBoxReturnValue = await dialog.showMessageBox({
        type: 'error',
        message: 'Orbit can’t read its data',
        detail: `${damaged}\n\nRestore the backup from ${when}? Anything changed since then is not in it.`,
        buttons: ['Quit', 'Restore Backup'],
        defaultId: 1,
        cancelId: 0,
        noLink: true,
      });
      return result.response === 1 ? RecoveryAnswer.Restore : RecoveryAnswer.Quit;
    }
    const result: MessageBoxReturnValue = await dialog.showMessageBox({
      type: 'error',
      message: 'Orbit can’t read its data, and there is no backup',
      detail: `${damaged}\n\nOrbit can start with empty data. Your mail and calendars come back from your accounts.`,
      buttons: ['Quit', 'Start With Empty Data'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    });
    return result.response === 1 ? RecoveryAnswer.StartFresh : RecoveryAnswer.Quit;
  }

  public async tellRestoreFailed(reason: string): Promise<void> {
    await dialog.showMessageBox({
      type: 'warning',
      message: 'Orbit couldn’t restore the backup',
      detail: `${reason}\n\nYour data is as it was before you asked.`,
      buttons: ['OK'],
      noLink: true,
    });
  }
}
