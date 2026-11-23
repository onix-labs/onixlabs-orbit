import type { MailSendResult } from '@shared/mail/mail-send-result';

import { SendOutcome } from './send-outcome';
import type { SendReceipt } from './send-receipt';

/**
 * What the window is told of a message sent.
 * @param receipt What became of it.
 * @returns Returns the answer.
 */
export function resultOf(receipt: SendReceipt): MailSendResult {
  const until: string | undefined = receipt.until === undefined ? undefined : new Date(receipt.until).toISOString();
  switch (receipt.outcome) {
    case SendOutcome.Queued:
      return { isSent: true, isQueued: true };
    case SendOutcome.Held:
      return { isSent: true, heldId: receipt.heldId, heldUntil: until };
    case SendOutcome.Scheduled:
      return {
        isSent: true,
        scheduledFor: until,
        isHeldByOrbit: receipt.isHeldByOrbit === true,
        ...(receipt.heldId === undefined ? {} : { heldId: receipt.heldId }),
      };
    case SendOutcome.Sent:
      return { isSent: true };
  }
}
