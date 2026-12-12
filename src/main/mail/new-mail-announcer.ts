import type { Account } from '@shared/accounts/account';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { formatMailMessageLink } from '@shared/mail/format-mail-message-link';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import type { OrbitEvents } from '../events/orbit-events';
import type { AppLogger } from '../logging/app-logger';
import type { MailMessageDetail } from './cache/mail-message-detail';
import type { MessageDetailLoader } from './message-detail-loader';

/** A burst of new mail (the first sync after a holiday) wakes agents for the newest only. */
const maximumAnnounced: number = 20;

/**
 * Tells the rest of Orbit that new mail arrived, one `mail.message-received` event per message, so
 * the mail agent can wake. An invitation is named by its iCalendar UID, so the calendar part seeing
 * the same invitation produces one suggestion, not two.
 */
export class NewMailAnnouncer {
  public constructor(
    private readonly loader: MessageDetailLoader,
    private readonly events: OrbitEvents,
    private readonly logger: AppLogger,
    private readonly now: () => number,
  ) {}

  public async announce(account: Account, messages: ReadonlyArray<MailMessageSummary>): Promise<void> {
    const newest: Array<MailMessageSummary> = [...messages]
      .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt))
      .slice(0, maximumAnnounced);
    for (const message of newest) {
      let detail: MailMessageDetail | undefined;
      try {
        detail = await this.loader.load(account, message);
      } catch (error: unknown) {
        this.logger.warn('mail', 'Could not read a new message for its meeting links.', error);
      }
      this.events.post(this.eventFor(message, detail));
    }
  }

  private eventFor(message: MailMessageSummary, detail: MailMessageDetail | undefined): OrbitEvent {
    const sender: string = message.from.name === '' ? message.from.address : message.from.name;
    const invitationUid: string | undefined = detail?.invitationUid;
    return {
      part: OrbitPartName.Mail,
      kind: 'mail.message-received',
      subjectKey: invitationUid ?? message.id,
      summary: `New mail from ${sender}: ${message.subject}`,
      details: {
        accountId: message.accountId,
        messageId: message.id,
        // Opens the message from what an agent makes of it, such as an event's notes.
        messageLink: formatMailMessageLink({ accountId: message.accountId, messageId: message.id }),
        threadId: message.threadId,
        from: { name: message.from.name, address: message.from.address },
        subject: message.subject,
        preview: message.preview,
        receivedAt: message.receivedAt,
        meetingLinks: [...(detail?.meetingLinks ?? [])],
        hasInvitation: invitationUid !== undefined,
        invitationUid,
      },
      occurredAt: new Date(this.now()).toISOString(),
    };
  }
}
