import { ComposeMode } from '@shared/mail/compose-mode';
import { formatAddressList } from '@shared/mail/format-address-list';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessage } from '@shared/mail/mail-message';

import type { ComposeDraft } from './compose-draft';
import { htmlToMailMarkdown } from './html-to-mail-markdown';
import { textToMailMarkdown } from './text-to-mail-markdown';

/**
 * Opens a draft from the account's Drafts folder (written in Orbit or on the service's website)
 * to carry on with: its recipients, subject and text, reduced to the editor's own formatting.
 * Sending it deletes the draft.
 * @param message The draft.
 * @returns Returns what the compose window starts with.
 */
export function draftFromMessage(message: MailMessage): ComposeDraft {
  const body: string =
    message.body.kind === MailBodyKind.Html
      ? htmlToMailMarkdown(new DOMParser().parseFromString(message.body.content, 'text/html').body)
      : textToMailMarkdown(message.body.content);
  return {
    mode: ComposeMode.New,
    accountId: message.accountId,
    original: undefined,
    to: formatAddressList(message.to),
    cc: formatAddressList(message.cc),
    bcc: '',
    subject: message.subject,
    body,
    remoteId: message.id,
  };
}
