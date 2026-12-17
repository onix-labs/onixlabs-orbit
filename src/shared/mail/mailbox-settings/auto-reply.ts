import type { AutoReplyAudience } from './auto-reply-audience';
import type { AutoReplyState } from './auto-reply-state';

/**
 * An account's out-of-office reply, as the service keeps it. Messages are plain text.
 */
export interface AutoReply {
  readonly state: AutoReplyState;
  /** When a scheduled reply starts, as an ISO 8601 instant. */
  readonly startsAt?: string | undefined;
  /** When a scheduled reply ends, as an ISO 8601 instant. */
  readonly endsAt?: string | undefined;
  /** The reply; Outlook sends it to people in the organisation, Gmail to everyone it answers. */
  readonly message: string;
  /** Outlook only: the reply to people outside the organisation, when it differs. */
  readonly externalMessage?: string | undefined;
  /** Gmail only: the reply's subject. */
  readonly subject?: string | undefined;
  readonly audience: AutoReplyAudience;
}
