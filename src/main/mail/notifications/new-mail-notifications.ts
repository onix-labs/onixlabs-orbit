import type { Account } from '@shared/accounts/account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';

import type { AppLogger } from '../../logging/app-logger';
import { buildMailNotice } from './build-mail-notice';
import type { MailNotice } from './mail-notice';
import type { MailNotifier } from './mail-notifier';
import type { MailOpener } from './mail-opener';

/**
 * Turns new mail into desktop notifications, in the main process, so they come whether or not a
 * window is open. Only unread mail the user wants to hear of: in an inbox, or in their own folders
 * when asked; never Junk, Deleted, Sent, Drafts or All Mail, and never a muted account. The first
 * fetch of a new account announces nothing (the synchronizer reports mail only once caught up).
 */
export class NewMailNotifications {
  public constructor(
    private readonly settings: () => Promise<MailNotificationSettings>,
    private readonly notifier: MailNotifier,
    private readonly opener: MailOpener,
    private readonly logger: AppLogger,
  ) {}

  /**
   * Notifies of mail that arrived in one folder.
   * @param account The account.
   * @param folder The folder it arrived in.
   * @param messages The messages Orbit saw for the first time.
   */
  public async arrived(
    account: Account,
    folder: MailFolder,
    messages: ReadonlyArray<MailMessageSummary>,
  ): Promise<void> {
    const settings: MailNotificationSettings = await this.settings();
    if (!settings.isEnabled || settings.mutedAccountIds.includes(account.id) || !this.isWanted(folder, settings)) {
      return;
    }
    const unread: ReadonlyArray<MailMessageSummary> = [...messages]
      .filter((message: MailMessageSummary): boolean => !message.isRead)
      .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt));
    if (unread.length === 0) {
      return;
    }
    const notice: MailNotice = buildMailNotice(account, unread, settings.isPreviewShown);
    this.notifier.show(notice, settings.isSilent, (): void => {
      void this.open(notice);
    });
  }

  private isWanted(folder: MailFolder, settings: MailNotificationSettings): boolean {
    return folder.role === MailFolderRole.Inbox || (!settings.isInboxOnly && folder.role === MailFolderRole.Other);
  }

  private async open(notice: MailNotice): Promise<void> {
    try {
      await this.opener.open(notice.opens);
    } catch (error: unknown) {
      this.logger.warn('mail', 'Could not open the message a notification was for.', error);
    }
  }
}
