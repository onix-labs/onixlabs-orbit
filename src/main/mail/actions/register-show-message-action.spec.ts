import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { MailTestRig } from '../../testing/mail-test-rig';
import { RecordingMailOpener } from '../../testing/recording-mail-opener';
import { MessageLocator } from '../cross-part/message-locator';
import { registerShowMessageAction } from './register-show-message-action';

describe('mail.show-message', (): void => {
  let opener: RecordingMailOpener;
  let action: RegisteredAction;
  let message: MailMessageSummary;

  beforeEach(async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const registry: ActionRegistry = new ActionRegistry();
    opener = new RecordingMailOpener();
    registerShowMessageAction(registry, new MessageLocator(rig.cache, rig.service), opener);
    const registered: RegisteredAction | undefined = registry.get('mail.show-message');
    const first: MailMessageSummary | undefined = (await rig.service.listMessages({ limit: 1 }))[0];
    if (registered === undefined || first === undefined) {
      throw new Error('Not set up.');
    }
    action = registered;
    message = first;
  });

  it('shows the message it finds', async (): Promise<void> => {
    await expect(
      action.invoke({
        accountId: message.accountId,
        messageId: message.id,
        subject: message.subject,
        from: message.from.address,
        receivedAt: message.receivedAt,
      }),
    ).resolves.toEqual({ isShown: true });

    expect(opener.opened).toEqual([{ accountId: message.accountId, messageId: message.id }]);
  });

  it('shows nothing when the message is nowhere to be found', async (): Promise<void> => {
    await expect(
      action.invoke({
        accountId: message.accountId,
        messageId: 'no-such-message',
        subject: 'Nothing like it',
        from: 'nobody@example.com',
        receivedAt: '2001-01-01T00:00:00.000Z',
      }),
    ).resolves.toEqual({ isShown: false });

    expect(opener.opened).toEqual([]);
  });

  it('refuses input that is not a message', async (): Promise<void> => {
    await expect(
      action.invoke({ accountId: 'javascript:alert(1)', messageId: 'x', subject: '', from: '', receivedAt: 'now' }),
    ).rejects.toThrow();
    expect(opener.opened).toEqual([]);
  });
});
