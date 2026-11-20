import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { MailTestRig } from '../../testing/mail-test-rig';
import { registerMailActions } from './register-mail-actions';

function action(registry: ActionRegistry, name: string): RegisteredAction {
  const found: RegisteredAction | undefined = registry.get(name);
  if (found === undefined) {
    throw new Error(`${name} is not registered.`);
  }
  return found;
}

function messageIdOf(value: unknown): string {
  if (Array.isArray(value)) {
    const first: unknown = value[0];
    if (typeof first === 'object' && first !== null && 'messageId' in first && typeof first.messageId === 'string') {
      return first.messageId;
    }
  }
  throw new Error('No message in the answer.');
}

describe('registerMailActions', (): void => {
  let registry: ActionRegistry;
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    registry = new ActionRegistry();
    registerMailActions(registry, rig.service);
    await rig.service.listMessages({ limit: 1 });
  });

  it('registers each action with an honest effect', (): void => {
    const effects: Record<string, ActionEffect> = Object.fromEntries(
      registry
        .list(OrbitPartName.Mail)
        .map((summary: ActionSummary): [string, ActionEffect] => [summary.name, summary.effect]),
    );
    expect(effects).toEqual({
      'mail.list-messages': ActionEffect.Read,
      'mail.read-message': ActionEffect.Read,
      'mail.search-mail': ActionEffect.Read,
      'mail.draft-reply': ActionEffect.Change,
      'mail.send-message': ActionEffect.Send,
      'mail.move-message': ActionEffect.Change,
      'mail.mark-read': ActionEffect.Change,
      'mail.flag-message': ActionEffect.Change,
      'mail.delete-message': ActionEffect.Delete,
    });
  });

  it('lists unread inbox mail and reads a message as text', async (): Promise<void> => {
    const unread: unknown = await action(registry, 'mail.list-messages').invoke({ unreadOnly: true, limit: 5 });
    expect(Array.isArray(unread) && unread.length > 0).toBe(true);
    const found: unknown = await action(registry, 'mail.search-mail').invoke({ query: 'account limited' });
    const message: unknown = await action(registry, 'mail.read-message').invoke({
      accountId: pretendAccount.id,
      messageId: messageIdOf(found),
    });
    expect(message).toMatchObject({ subject: 'Action required: your account has been limited' });
    expect(JSON.stringify(message)).toContain(
      'https://www.paypal.com/verify (http://paypa1-security.example/verify/login.php?id=88213)',
    );
    expect(JSON.stringify(message)).not.toContain('<script');
  });

  it('drafts a reply without sending it', async (): Promise<void> => {
    const found: unknown = await action(registry, 'mail.search-mail').invoke({ query: 'dinner saturday' });
    const draft: unknown = await action(registry, 'mail.draft-reply').invoke({
      accountId: pretendAccount.id,
      messageId: messageIdOf(found),
      body: 'Yes please!',
    });
    expect(JSON.stringify(draft)).toMatch(/"draftId":"[^"]+"/);
    const drafts: unknown = await action(registry, 'mail.list-messages').invoke({ folderRole: 'drafts' });
    expect(JSON.stringify(drafts)).toContain('Re: Dinner on Saturday?');
    const sent: unknown = await action(registry, 'mail.list-messages').invoke({ folderRole: 'sent' });
    expect(JSON.stringify(sent)).not.toContain('Re: Dinner on Saturday?');
  });

  it('refuses to move a message to Deleted', async (): Promise<void> => {
    const found: unknown = await action(registry, 'mail.search-mail').invoke({ query: 'dinner' });
    const trash: string | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Trash,
    )?.id;
    await expect(
      action(registry, 'mail.move-message').invoke({
        accountId: pretendAccount.id,
        messageId: messageIdOf(found),
        folderId: trash,
      }),
    ).rejects.toThrow();
  });

  it('refuses ids an agent made up', async (): Promise<void> => {
    await expect(
      action(registry, 'mail.read-message').invoke({ accountId: 'account-nobody', messageId: 'made-up' }),
    ).rejects.toThrow();
  });
});
