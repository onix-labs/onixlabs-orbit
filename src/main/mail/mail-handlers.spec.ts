import { pretendAccount } from '@shared/accounts/pretend-account';
import { sendMailContract } from '@shared/ipc/contracts/send-mail-contract';
import { stageMailAttachmentContract } from '@shared/ipc/contracts/stage-mail-attachment-contract';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import { ComposeMode } from '@shared/mail/compose-mode';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { beforeEach, describe, expect, it } from 'vitest';

import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcListener } from '../ipc/ipc-listener';
import { IpcMainPort } from '../ipc/ipc-main-port';
import { IpcRegistry } from '../ipc/ipc-registry';
import type { PageQuestionListener } from '../ipc/page-question-listener';
import type { PageMessageListener } from '../ipc/page-message-listener';
import { TrustedSenderPolicy } from '../ipc/trusted-sender-policy';
import { createSilentLogger } from '../testing/create-silent-logger';
import { MailTestRig } from '../testing/mail-test-rig';
import { MailHandlers } from './mail-handlers';

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Mail listens to no web pages.
  }

  public answer(_channel: PageChannel, _listener: PageQuestionListener): void {
    // Mail answers no web pages.
  }

  public async invoke(channel: IpcChannel, payload: unknown): Promise<unknown> {
    const listener: IpcListener | undefined = this.listeners.get(channel);
    if (listener === undefined) {
      throw new Error(`Nothing handles ${channel}.`);
    }
    return listener(appWindow, payload);
  }
}

const appWindow: IpcInvocation = { senderId: 1, senderUrl: 'app://orbit/', isTopFrame: true };

function message(to: string): OutgoingMail {
  return {
    accountId: pretendAccount.id,
    mode: ComposeMode.New,
    to: [{ name: 'Someone', address: to }],
    cc: [],
    bcc: [],
    subject: 'Engines',
    body: 'How is the engine?',
  };
}

describe('MailHandlers sending', (): void => {
  let port: MemoryIpcMainPort;

  beforeEach(async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    port = new MemoryIpcMainPort();
    const registry: IpcRegistry = new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger());
    new MailHandlers(rig.service, createSilentLogger()).register(registry);
  });

  it('answers that a message was sent', async (): Promise<void> => {
    await expect(port.invoke(sendMailContract.channel, message('ada@example.com'))).resolves.toEqual({
      ok: true,
      value: { isSent: true },
    });
  });

  it('answers why a send failed, rather than failing the request', async (): Promise<void> => {
    await expect(port.invoke(sendMailContract.channel, message('nobody@bounce.invalid'))).resolves.toEqual({
      ok: true,
      value: { isSent: false, failure: MailSendFailure.Refused },
    });
  });

  it('never tells the window what the service said, which may carry addresses', async (): Promise<void> => {
    const answer: unknown = await port.invoke(sendMailContract.channel, message('nobody@bounce.invalid'));

    expect(JSON.stringify(answer)).not.toContain('bounce.invalid');
  });

  it('stages a file from bytes, and refuses a request that names a path', async (): Promise<void> => {
    const staged: unknown = await port.invoke(stageMailAttachmentContract.channel, {
      name: 'a.txt',
      contentType: 'text/plain',
      bytes: new TextEncoder().encode('Hi'),
    });
    expect(staged).toMatchObject({ ok: true, value: { name: 'a.txt', size: 2 } });

    await expect(
      port.invoke(stageMailAttachmentContract.channel, {
        name: 'passwd',
        contentType: 'text/plain',
        bytes: new Uint8Array(),
        path: '/etc/passwd',
      }),
    ).resolves.toMatchObject({ ok: false, code: IpcErrorCode.InvalidRequest });
  });

  it('answers that a file is missing when a message names one never staged', async (): Promise<void> => {
    await expect(
      port.invoke(sendMailContract.channel, {
        ...message('ada@example.com'),
        attachments: [`staged-${'a'.repeat(32)}`],
      }),
    ).resolves.toEqual({ ok: true, value: { isSent: false, failure: MailSendFailure.AttachmentMissing } });
  });
});
