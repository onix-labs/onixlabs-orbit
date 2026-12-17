import type { AutoReply } from './auto-reply';
import { AutoReplyState } from './auto-reply-state';

/**
 * Whether an out-of-office reply is answering mail at a time.
 * @param autoReply The reply.
 * @param now The time, in milliseconds since the epoch.
 * @returns Returns `true` when it is on, or scheduled and the time is inside its window.
 */
export function isAutoReplyActive(autoReply: AutoReply, now: number): boolean {
  switch (autoReply.state) {
    case AutoReplyState.Off:
      return false;
    case AutoReplyState.On:
      return true;
    case AutoReplyState.Scheduled: {
      const startsAt: number = autoReply.startsAt === undefined ? -Infinity : Date.parse(autoReply.startsAt);
      const endsAt: number = autoReply.endsAt === undefined ? Infinity : Date.parse(autoReply.endsAt);
      return now >= startsAt && now < endsAt;
    }
  }
}
