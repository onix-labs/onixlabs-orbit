import { cancelHeldMailContract } from '@shared/ipc/contracts/cancel-held-mail-contract';
import { cancelScheduledMailContract } from '@shared/ipc/contracts/cancel-scheduled-mail-contract';
import { listScheduledMailContract } from '@shared/ipc/contracts/list-scheduled-mail-contract';
import { listSnoozedMailContract } from '@shared/ipc/contracts/list-snoozed-mail-contract';
import { snoozeMailContract } from '@shared/ipc/contracts/snooze-mail-contract';
import { unsnoozeMailContract } from '@shared/ipc/contracts/unsnooze-mail-contract';
import type { CancelScheduledRequest } from '@shared/mail/cancel-scheduled-request';
import type { HeldSendRef } from '@shared/mail/held-send-ref';
import type { MessageRef } from '@shared/mail/message-ref';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { SnoozeRequest } from '@shared/mail/snooze-request';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import type { UnsentDraft } from '@shared/mail/unsent-draft';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailService } from '../mail-service';

/**
 * Undo Send, Send Later and Snooze.
 */
export class MailLaterHandlers {
  public constructor(private readonly mail: MailService) {}

  public register(registry: IpcRegistry): void {
    registry.handle(cancelHeldMailContract, async (ref: HeldSendRef): Promise<boolean> =>
      this.mail.cancelHeld(ref.heldId),
    );
    registry.handle(listScheduledMailContract, async (): Promise<ReadonlyArray<ScheduledMail>> =>
      this.mail.listScheduled(),
    );
    registry.handle(cancelScheduledMailContract, async (request: CancelScheduledRequest): Promise<UnsentDraft | null> =>
      this.mail.cancelScheduled(request),
    );
    registry.handle(snoozeMailContract, async (request: SnoozeRequest): Promise<boolean> => this.mail.snooze(request));
    registry.handle(listSnoozedMailContract, async (): Promise<ReadonlyArray<SnoozedMail>> => this.mail.listSnoozed());
    registry.handle(unsnoozeMailContract, async (ref: MessageRef): Promise<boolean> => this.mail.unsnooze(ref));
  }
}
