import type { MailNotice } from './mail-notice';

/**
 * Shows new-mail notifications on the desktop.
 */
export abstract class MailNotifier {
  /**
   * Shows a notification.
   * @param notice What it says.
   * @param isSilent Whether to show it without a sound.
   * @param onClick What clicking it does.
   */
  public abstract show(notice: MailNotice, isSilent: boolean, onClick: () => void): void;
}
