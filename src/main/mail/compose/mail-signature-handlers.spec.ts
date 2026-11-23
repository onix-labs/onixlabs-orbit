import { pretendAccount } from '@shared/accounts/pretend-account';
import { listMailSignaturesContract } from '@shared/ipc/contracts/list-mail-signatures-contract';
import { saveMailSignatureContract } from '@shared/ipc/contracts/save-mail-signature-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { PageChannel } from '@shared/ipc/page-channel';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountPasswordStore } from '../../accounts/account-password-store';
import { AccountStore } from '../../accounts/account-store';
import { AccountTokenStore } from '../../accounts/account-token-store';
import { OAuthClient } from '../../accounts/oauth/oauth-client';
import { OrbitAccountDirectory } from '../../accounts/orbit-account-directory';
import { SignInSettingsStore } from '../../accounts/sign-in-settings-store';
import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import { IpcRegistry } from '../../ipc/ipc-registry';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { SecretStore } from '../../secrets/secret-store';
import type { InProcessDatabase } from '../../storage/in-process-database';
import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { MaskingEncryption } from '../../testing/masking-encryption';
import { ComposeSettingsStore } from './compose-settings-store';
import { MailSignatureHandlers } from './mail-signature-handlers';
import { MailSignatureStore } from './mail-signature-store';

const appWindow: IpcInvocation = { senderId: 1, senderUrl: 'app://orbit/', isTopFrame: true };

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Signatures listen to no web pages.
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

describe('MailSignatureHandlers', (): void => {
  let port: MemoryIpcMainPort;

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = await createMailTestDatabase();
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    const directory: OrbitAccountDirectory = new OrbitAccountDirectory(
      new AccountStore(database),
      new AccountTokenStore(secrets),
      new AccountPasswordStore(secrets),
      new SignInSettingsStore(database, secrets, undefined),
      new OAuthClient(new ScriptedHttpClient(), (): number => 0),
      (): number => 0,
    );
    port = new MemoryIpcMainPort();
    const registry: IpcRegistry = new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger());
    new MailSignatureHandlers(directory, new MailSignatureStore(database), new ComposeSettingsStore(database)).register(
      registry,
    );
  });

  it('keeps a signature and lists it', async (): Promise<void> => {
    await port.invoke(saveMailSignatureContract.channel, {
      accountId: pretendAccount.id,
      text: 'Ada',
      isOnReplies: true,
    });

    await expect(port.invoke(listMailSignaturesContract.channel, undefined)).resolves.toEqual({
      ok: true,
      value: [{ accountId: pretendAccount.id, text: 'Ada', isOnReplies: true }],
    });
  });

  it('refuses a signature for an account that is not connected, or one too long', async (): Promise<void> => {
    await expect(
      port.invoke(saveMailSignatureContract.channel, { accountId: 'account-nobody', text: 'x', isOnReplies: false }),
    ).resolves.toMatchObject({ ok: false, code: IpcErrorCode.Failed });
    await expect(
      port.invoke(saveMailSignatureContract.channel, {
        accountId: pretendAccount.id,
        text: 'x'.repeat(4001),
        isOnReplies: false,
      }),
    ).resolves.toMatchObject({ ok: false, code: IpcErrorCode.InvalidRequest });
  });
});
