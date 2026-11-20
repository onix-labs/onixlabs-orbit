import { addMailInvitationContract } from '@shared/ipc/contracts/add-mail-invitation-contract';
import { answerMailInvitationContract } from '@shared/ipc/contracts/answer-mail-invitation-contract';
import { createTodoFromMailContract } from '@shared/ipc/contracts/create-todo-from-mail-contract';
import { saveMailToNotesContract } from '@shared/ipc/contracts/save-mail-to-notes-contract';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { AnswerInvitationRequest } from '@shared/mail/answer-invitation-request';
import type { CopiedMessage } from '@shared/mail/copied-message';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import type { MessageRef } from '@shared/mail/message-ref';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailCopies } from './mail-copies';
import type { MailInvitations } from './mail-invitations';

/**
 * The reading pane's buttons that hand a message to another part: the calendar, to-dos, notes.
 * Each runs only because the user pressed it.
 */
export class MailCrossPartHandlers {
  public constructor(
    private readonly invitations: MailInvitations,
    private readonly copies: MailCopies,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(addMailInvitationContract, async (request: MessageRef): Promise<AddedInvitation> =>
      this.invitations.add(request),
    );
    registry.handle(answerMailInvitationContract, async (request: AnswerInvitationRequest): Promise<InvitationAnswer> =>
      this.invitations.answer(request),
    );
    registry.handle(createTodoFromMailContract, async (request: MessageRef): Promise<CopiedMessage> =>
      this.copies.createTodo(request),
    );
    registry.handle(saveMailToNotesContract, async (request: MessageRef): Promise<CopiedMessage> =>
      this.copies.saveToNotes(request),
    );
  }
}
