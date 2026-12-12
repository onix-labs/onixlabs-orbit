import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { MailTestRig } from '../../testing/mail-test-rig';
import { registerCalendarMailActions } from './register-calendar-mail-actions';

const invitation: string = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'METHOD:REQUEST',
  'BEGIN:VEVENT',
  'UID:meeting-1',
  'SUMMARY:Planning',
  'END:VEVENT',
  'END:VCALENDAR',
  '',
].join('\r\n');

function action(registry: ActionRegistry, name: string): RegisteredAction {
  const found: RegisteredAction | undefined = registry.get(name);
  if (found === undefined) {
    throw new Error(`${name} is not registered.`);
  }
  return found;
}

describe('registerCalendarMailActions', (): void => {
  let registry: ActionRegistry;
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    registry = new ActionRegistry();
    registerCalendarMailActions(registry, rig.service);
    await rig.service.listMessages({ limit: 1 });
  });

  it('reads addresses freely, but sending always needs the user', (): void => {
    const effects: Record<string, ActionEffect> = Object.fromEntries(
      registry.list().map((summary: ActionSummary): [string, ActionEffect] => [summary.name, summary.effect]),
    );

    expect(effects).toEqual({
      'mail.suggest-addresses': ActionEffect.Read,
      'mail.send-calendar-message': ActionEffect.Send,
    });
  });

  it('sends an invitation from the account named, to every attendee', async (): Promise<void> => {
    await action(registry, 'mail.send-calendar-message').invoke({
      accountId: pretendAccount.id,
      to: [
        { name: 'Ada', address: 'ada@example.com' },
        { name: '', address: 'grace@example.com' },
      ],
      method: 'REQUEST',
      subject: 'Invitation: Planning',
      text: 'You’re invited.',
      ics: invitation,
    });

    await rig.service.refresh();
    const sent: ReadonlyArray<MailMessageSummary> = await rig.service.listByRole(MailFolderRole.Sent, undefined, 50);
    expect(sent.some((message: MailMessageSummary): boolean => message.subject === 'Invitation: Planning')).toBe(true);
  });

  it('refuses a calendar whose method is not the one named', async (): Promise<void> => {
    await expect(
      action(registry, 'mail.send-calendar-message').invoke({
        accountId: pretendAccount.id,
        to: [{ name: '', address: 'ada@example.com' }],
        method: 'CANCEL',
        subject: 'Cancelled: Planning',
        text: '',
        ics: invitation,
      }),
    ).rejects.toThrow();
  });

  it('refuses a recipient that is not an address, and a subject of two lines', async (): Promise<void> => {
    const send: RegisteredAction = action(registry, 'mail.send-calendar-message');
    await expect(
      send.invoke({
        accountId: pretendAccount.id,
        to: [{ name: '', address: 'ada@example.com>, eve@example.com' }],
        method: 'REQUEST',
        subject: 'Planning',
        text: '',
        ics: invitation,
      }),
    ).rejects.toThrow();
    await expect(
      send.invoke({
        accountId: pretendAccount.id,
        to: [{ name: '', address: 'ada@example.com' }],
        method: 'REQUEST',
        subject: 'Planning\r\nBcc: eve@example.com',
        text: '',
        ics: invitation,
      }),
    ).rejects.toThrow();
  });

  it('suggests nobody for nothing typed', async (): Promise<void> => {
    await expect(action(registry, 'mail.suggest-addresses').invoke({ query: '' })).resolves.toEqual([]);
  });

  it('suggests people the user has written to', async (): Promise<void> => {
    await rig.service.send({
      accountId: pretendAccount.id,
      mode: ComposeMode.New,
      to: [{ name: 'Katherine Johnson', address: 'katherine@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Hello',
      body: 'Hi',
    });

    await expect(action(registry, 'mail.suggest-addresses').invoke({ query: 'kath' })).resolves.toEqual([
      { name: 'Katherine Johnson', address: 'katherine@example.com' },
    ]);
  });
});
