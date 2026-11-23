import { pretendAccount } from '@shared/accounts/pretend-account';
import { saveMailAttachmentAsContract } from '@shared/ipc/contracts/save-mail-attachment-as-contract';
import { saveMailAttachmentContract } from '@shared/ipc/contracts/save-mail-attachment-contract';
import { IpcChannel } from '@shared/ipc/ipc-channel';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { PageChannel } from '@shared/ipc/page-channel';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { EventPublisher } from '../../ipc/event-publisher';
import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import { IpcRegistry } from '../../ipc/ipc-registry';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import { RendererBroadcaster } from '../../ipc/renderer-broadcaster';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { MailTestRig } from '../../testing/mail-test-rig';
import { AttachmentTransfers } from './attachment-transfers';
import { MailAttachmentHandlers } from './mail-attachment-handlers';
import { SaveLocationPicker } from './save-location-picker';

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Attachments listen to no web pages.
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

class RecordingBroadcaster extends RendererBroadcaster {
  public readonly sent: Array<[number, IpcChannel, unknown]> = [];

  public broadcast(_channel: IpcChannel, _payload: unknown): void {
    // Progress goes to one window, never all.
  }

  public sendTo(webContentsId: number, channel: IpcChannel, payload: unknown): void {
    this.sent.push([webContentsId, channel, payload]);
  }
}

class CancelledPicker extends SaveLocationPicker {
  public async pick(_suggestedName: string, _senderId: number): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }
}

const appWindow: IpcInvocation = { senderId: 7, senderUrl: 'app://orbit/', isTopFrame: true };

describe('MailAttachmentHandlers', (): void => {
  let port: MemoryIpcMainPort;
  let broadcaster: RecordingBroadcaster;
  let attachment: { accountId: string; messageId: string; attachmentId: string };

  beforeEach(async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    port = new MemoryIpcMainPort();
    broadcaster = new RecordingBroadcaster();
    let clock: number = 0;
    new MailAttachmentHandlers(
      rig.service,
      new AttachmentTransfers(),
      new CancelledPicker(),
      new EventPublisher(broadcaster),
      (): number => (clock += 1000),
    ).register(new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger()));
    const summary: MailMessageSummary | undefined = (await rig.service.search({ query: 'invoice', limit: 5 }))[0];
    if (summary === undefined) {
      throw new Error('No invoice.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: pretendAccount.id, messageId: summary.id });
    const file: MailAttachment | undefined = message.attachments[0];
    if (file === undefined) {
      throw new Error('No attachment.');
    }
    attachment = { accountId: message.accountId, messageId: message.id, attachmentId: file.id };
  });

  it('tells only the window that asked how far its save has got', async (): Promise<void> => {
    await expect(
      port.invoke(saveMailAttachmentContract.channel, { ...attachment, transferId: 'transfer-0001' }),
    ).resolves.toEqual({ ok: true, value: { fileName: 'INV-2026-1042.pdf' } });

    expect(broadcaster.sent.length).toBeGreaterThan(0);
    expect(broadcaster.sent[0]).toEqual([
      7,
      IpcChannel.MailAttachmentProgress,
      expect.objectContaining({ transferId: 'transfer-0001' }),
    ]);
  });

  it('turns away a transfer id that could be anything', async (): Promise<void> => {
    await expect(
      port.invoke(saveMailAttachmentContract.channel, { ...attachment, transferId: '../../etc<script>' }),
    ).resolves.toMatchObject({ ok: false, code: IpcErrorCode.InvalidRequest });
  });

  it('saves nothing when Save As is cancelled', async (): Promise<void> => {
    await expect(port.invoke(saveMailAttachmentAsContract.channel, attachment)).resolves.toEqual({
      ok: true,
      value: { isSaved: false, fileName: '' },
    });
  });
});
