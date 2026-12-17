import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';

/**
 * Why an out-of-office reply can't be saved as it is, in words for the user.
 * @param autoReply The reply.
 * @returns Returns the reason, or `undefined` when it can be saved.
 */
export function checkAutoReply(autoReply: AutoReply): string | undefined {
  if (autoReply.state === AutoReplyState.Off) {
    return undefined;
  }
  if (autoReply.message.trim() === '') {
    return 'Write the reply first.';
  }
  if (autoReply.state === AutoReplyState.Scheduled) {
    if (autoReply.startsAt === undefined || autoReply.endsAt === undefined) {
      return 'Choose when the reply starts and when it ends.';
    }
    if (Date.parse(autoReply.endsAt) <= Date.parse(autoReply.startsAt)) {
      return 'Choose an end after the start.';
    }
  }
  return undefined;
}
