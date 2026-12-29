import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { CopiedMessage } from '@shared/mail/copied-message';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MessageRef } from '@shared/mail/message-ref';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { todoSourceSchema } from '@shared/todos/todo-source-schema';
import { beforeEach, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import { MailTestRig } from '../../testing/mail-test-rig';
import { InvitationNotAnswerableError } from '../errors/invitation-not-answerable-error';
import { PartUnavailableError } from '../errors/part-unavailable-error';
import { MailCopies } from './mail-copies';
import { MailInvitations } from './mail-invitations';

interface IcsInput {
  readonly ics: string;
}

interface RespondInput {
  readonly eventId: string;
  readonly response: InvitationResponse;
}

interface TodoInput {
  readonly todo: { readonly title: string; readonly notes?: string | undefined; readonly source?: unknown };
}

interface NoteInput {
  readonly title?: string | undefined;
  readonly body?: string | undefined;
}

// Stands in for the calendar, to-dos and notes parts: only their actions, as mail sees them.
class FakeParts {
  public readonly imported: Array<string> = [];
  public readonly answered: Array<RespondInput> = [];
  public readonly todos: Array<TodoInput> = [];
  public readonly notes: Array<NoteInput> = [];
  /** Whether the invitation lives only in Orbit's own calendar, so mail must send the reply. */
  public keptInOrbit: boolean = true;

  public register(registry: ActionRegistry, withCalendar: boolean): void {
    if (withCalendar) {
      registry.register<IcsInput, unknown>({
        name: 'calendar.import-invitation',
        part: OrbitPartName.Calendar,
        title: 'Import',
        description: 'Import.',
        effect: ActionEffect.Change,
        input: z.strictObject({ ics: z.string() }),
        run: async (input: IcsInput): Promise<unknown> => {
          this.imported.push(input.ics);
          return Promise.resolve({
            eventId: 'event-1',
            title: 'Design sync',
            start: '2026-11-26T14:00:00.000Z',
            isNew: this.imported.length === 1,
            isCancelled: false,
          });
        },
      });
      registry.register<RespondInput, unknown>({
        name: 'calendar.respond-to-invitation',
        part: OrbitPartName.Calendar,
        title: 'Respond',
        description: 'Respond.',
        effect: ActionEffect.Book,
        input: z.strictObject({ eventId: z.string(), response: z.enum(InvitationResponse) }),
        run: async (input: RespondInput): Promise<unknown> => {
          this.answered.push(input);
          return Promise.resolve(
            this.keptInOrbit
              ? {
                  myResponse: input.response,
                  replyIcs: 'BEGIN:VCALENDAR\r\nMETHOD:REPLY\r\nEND:VCALENDAR',
                  replyTo: 'lena@example.com',
                }
              : { myResponse: input.response },
          );
        },
      });
    }
    registry.register<TodoInput, unknown>({
      name: 'todos.create-todo',
      part: OrbitPartName.Todos,
      title: 'Create to-do',
      description: 'Create.',
      effect: ActionEffect.Change,
      input: z.object({
        todo: z.object({ title: z.string(), notes: z.string().optional(), source: z.unknown().optional() }),
      }),
      run: async (input: TodoInput): Promise<unknown> => {
        this.todos.push(input);
        return Promise.resolve({ id: 'todo-1', title: input.todo.title });
      },
    });
    registry.register<NoteInput, unknown>({
      name: 'notes.create-note',
      part: OrbitPartName.Notes,
      title: 'Create note',
      description: 'Create.',
      effect: ActionEffect.Change,
      input: z.object({ title: z.string().optional(), body: z.string().optional() }),
      run: async (input: NoteInput): Promise<unknown> => {
        this.notes.push(input);
        return Promise.resolve({ id: 'note-1', title: input.title ?? '' });
      },
    });
  }
}

describe('mail handing messages to other parts', (): void => {
  let rig: MailTestRig;
  let parts: FakeParts;
  let invitations: MailInvitations;
  let copies: MailCopies;

  async function refOf(subject: string): Promise<MessageRef> {
    const found: MailMessageSummary | undefined = (await rig.service.listMessages({ limit: 100 })).find(
      (message: MailMessageSummary): boolean => message.subject.includes(subject),
    );
    if (found === undefined) {
      throw new Error(`No message about ${subject}.`);
    }
    return { accountId: found.accountId, messageId: found.id };
  }

  async function sentSubjects(): Promise<ReadonlyArray<string>> {
    await rig.synchronizer.syncAll();
    const sent: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Sent,
    );
    if (sent === undefined) {
      throw new Error('No Sent folder.');
    }
    return (
      await rig.service.listMessages({ folder: { accountId: sent.accountId, folderId: sent.id }, limit: 50 })
    ).map((message: MailMessageSummary): string => message.subject);
  }

  function wire(withCalendar: boolean): void {
    const registry: ActionRegistry = new ActionRegistry();
    parts = new FakeParts();
    parts.register(registry, withCalendar);
    invitations = new MailInvitations(rig.service, registry);
    copies = new MailCopies(rig.service, registry);
  }

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    wire(true);
  });

  it('adds the attached invitation to the calendar through its action', async (): Promise<void> => {
    const added: AddedInvitation = await invitations.add(await refOf('Design sync'));
    expect(added).toEqual({ title: 'Design sync', start: '2026-11-26T14:00:00.000Z', isNew: true, isCancelled: false });
    expect(parts.imported[0]).toContain('UID:7kq2m9design-sync-2026-11-26@google.com');
  });

  it('answers an invitation kept in Orbit and emails the reply to the organiser', async (): Promise<void> => {
    const answer: InvitationAnswer = await invitations.answer({
      ...(await refOf('Design sync')),
      response: InvitationResponse.Accept,
    });
    expect(parts.answered).toEqual([{ eventId: 'event-1', response: InvitationResponse.Accept }]);
    expect(answer).toEqual({ title: 'Design sync', repliedTo: 'lena@example.com' });
    expect(await sentSubjects()).toContain('Accepted: Design sync');
  });

  it('sends nothing itself when the account’s calendar tells the organiser', async (): Promise<void> => {
    parts.keptInOrbit = false;
    const answer: InvitationAnswer = await invitations.answer({
      ...(await refOf('Design sync')),
      response: InvitationResponse.Decline,
    });
    expect(answer.repliedTo).toBeUndefined();
    expect(await sentSubjects()).not.toContain('Declined: Design sync');
  });

  it('refuses a message without an invitation, and says when the calendar is missing', async (): Promise<void> => {
    await expect(invitations.add(await refOf('Dinner'))).rejects.toThrow('no invitation');
    wire(false);
    await expect(invitations.add(await refOf('Design sync'))).rejects.toBeInstanceOf(PartUnavailableError);
    expect(InvitationNotAnswerableError.name).toBe('InvitationNotAnswerableError');
  });

  it('makes a to-do and a note from a message through those parts’ actions', async (): Promise<void> => {
    const ref: MessageRef = await refOf('Dinner');
    const todo: CopiedMessage = await copies.createTodo(ref);
    expect(todo.title).toContain('Dinner');
    expect(parts.todos[0]?.todo.notes).toMatch(/^From /);
    expect(parts.todos[0]?.todo.source).toMatchObject({
      kind: TodoSourceKind.Mail,
      accountId: ref.accountId,
      messageId: ref.messageId,
    });
    expect(todoSourceSchema.parse(parts.todos[0]?.todo.source)).toMatchObject({ subject: todo.title });

    const note: CopiedMessage = await copies.saveToNotes(ref);
    expect(note.title).toContain('Dinner');
    expect(parts.notes[0]?.body).toContain('**From:**');
    expect(parts.notes[0]?.body).toContain('Lebanese');
  });
});
