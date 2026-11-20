import type { Account } from '@shared/accounts/account';
import { findMeetingLinks } from '@shared/mail/find-meeting-links';
import { htmlToText } from '@shared/mail/html-to-text';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { parseIcsUid } from '@shared/mail/parse-ics-uid';

import type { MailCacheStore } from './cache/mail-cache-store';
import type { MailMessageDetail } from './cache/mail-message-detail';
import type { AttachmentContent } from './providers/attachment-content';
import type { FetchedMessage } from './providers/fetched-message';
import type { MailProvider } from './providers/mail-provider';
import type { MailProviderRegistry } from './providers/mail-provider-registry';

/** Invitations are small; anything bigger is not read for its UID. */
const maximumInvitationBytes: number = 1024 * 1024;

function isInvitation(attachment: MailAttachment): boolean {
  return (
    attachment.contentType.toLowerCase().startsWith('text/calendar') || attachment.name.toLowerCase().endsWith('.ics')
  );
}

/**
 * Fetches a message's body on demand and keeps it: the cache first, the provider otherwise. Finds
 * the meeting links in the body and the UID of an attached invitation while it is at it.
 */
export class MessageDetailLoader {
  public constructor(
    private readonly cache: MailCacheStore,
    private readonly providers: MailProviderRegistry,
    private readonly now: () => number,
  ) {}

  public async load(account: Account, summary: MailMessageSummary): Promise<MailMessageDetail> {
    const cached: MailMessageDetail | undefined = await this.cache.getDetail(account.id, summary.id);
    if (cached !== undefined) {
      return cached;
    }
    const provider: MailProvider = this.providers.for(account);
    const fetched: FetchedMessage = await provider.getMessage(summary);
    const invitationUid: string | undefined = await this.invitationUid(provider, summary, fetched.attachments);
    const detail: MailMessageDetail = {
      cc: fetched.cc,
      replyTo: fetched.replyTo,
      body: fetched.body,
      attachments: fetched.attachments,
      meetingLinks: findMeetingLinks(fetched.body.content),
      ...(invitationUid === undefined ? {} : { invitationUid }),
    };
    const text: string =
      fetched.body.kind === MailBodyKind.Html ? htmlToText(fetched.body.content) : fetched.body.content;
    if (fetched.summary.folderId === summary.folderId) {
      await this.cache.saveSummary(fetched.summary);
    }
    await this.cache.saveDetail(account.id, summary.id, detail, text, this.now());
    return detail;
  }

  private async invitationUid(
    provider: MailProvider,
    summary: MailMessageSummary,
    attachments: ReadonlyArray<MailAttachment>,
  ): Promise<string | undefined> {
    const invitation: MailAttachment | undefined = attachments.find(isInvitation);
    if (invitation === undefined || invitation.size > maximumInvitationBytes) {
      return undefined;
    }
    try {
      const content: AttachmentContent = await provider.getAttachment(summary.id, invitation.id);
      return parseIcsUid(new TextDecoder().decode(content.bytes));
    } catch {
      // An unreadable invitation only means no UID; the message still opens.
      return undefined;
    }
  }
}
