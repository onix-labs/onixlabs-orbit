import type { MailNotice } from '../mail/notifications/mail-notice';
import { MailNotifier } from '../mail/notifications/mail-notifier';

/**
 * {@link MailNotifier} that keeps what it was asked to show, and clicks the latest on request.
 */
export class RecordingMailNotifier extends MailNotifier {
  public readonly shown: Array<MailNotice> = [];
  private clickLatest: (() => void) | undefined = undefined;

  public show(notice: MailNotice, _isSilent: boolean, onClick: () => void): void {
    this.shown.push(notice);
    this.clickLatest = onClick;
  }

  public click(): void {
    this.clickLatest?.();
  }
}
