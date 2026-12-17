import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { pagePromptContract } from '@shared/ipc/contracts/page-prompt-contract';
import { pageTextContract } from '@shared/ipc/contracts/page-text-contract';
import type { PagePromptQuestion } from '@shared/browser/page-prompt-question';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { PageChannel } from '@shared/ipc/page-channel';
import type { PageText } from '@shared/browser/page-text';
import { ColorScheme } from '@shared/models/color-scheme';
import { defaultSettings } from '@shared/models/default-settings';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';
import { beforeEach, describe, expect, it } from 'vitest';

import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import type { IpcInvocation } from './ipc-invocation';
import type { IpcListener } from './ipc-listener';
import { IpcMainPort } from './ipc-main-port';
import { IpcRegistry } from './ipc-registry';
import type { PageMessage } from './page-message';
import type { PageMessageListener } from './page-message-listener';
import type { PageQuestionListener } from './page-question-listener';
import { TrustedSenderPolicy } from './trusted-sender-policy';

class MemoryIpcMainPort extends IpcMainPort {
  public readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public readonly pageListeners: Map<PageChannel, PageMessageListener> = new Map<PageChannel, PageMessageListener>();

  public readonly pageQuestions: Map<PageChannel, PageQuestionListener> = new Map<PageChannel, PageQuestionListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(channel: PageChannel, listener: PageMessageListener): void {
    this.pageListeners.set(channel, listener);
  }

  public answer(channel: PageChannel, listener: PageQuestionListener): void {
    this.pageQuestions.set(channel, listener);
  }

  public async invoke(channel: IpcChannel, invocation: IpcInvocation, payload: unknown): Promise<unknown> {
    const listener: IpcListener | undefined = this.listeners.get(channel);
    if (listener === undefined) {
      throw new Error(`Nothing handles ${channel}.`);
    }
    return listener(invocation, payload);
  }
}

const appWindow: IpcInvocation = { senderId: 1, senderUrl: 'app://orbit/', isTopFrame: true };

describe('IpcRegistry', (): void => {
  let port: MemoryIpcMainPort;
  let registry: IpcRegistry;

  beforeEach((): void => {
    port = new MemoryIpcMainPort();
    registry = new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), new AppLogger([], LogLevel.Error));
  });

  it('answers a valid request from an app window', async (): Promise<void> => {
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(defaultSettings));
    await expect(port.invoke(getSettingsContract.channel, appWindow, undefined)).resolves.toEqual({
      ok: true,
      value: defaultSettings,
    });
  });

  it('refuses a request from a web page without running the handler', async (): Promise<void> => {
    let ran: boolean = false;
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => {
      ran = true;
      return Promise.resolve(defaultSettings);
    });
    const result: unknown = await port.invoke(
      getSettingsContract.channel,
      { senderId: 2, senderUrl: 'https://evil.example/', isTopFrame: true },
      undefined,
    );
    expect(result).toMatchObject({ ok: false, code: IpcErrorCode.UntrustedSender });
    expect(ran).toBe(false);
  });

  it('refuses a request that does not match its contract', async (): Promise<void> => {
    registry.handle(updateSettingsContract, async (_update: SettingsUpdate): Promise<OrbitSettings> =>
      Promise.resolve(defaultSettings),
    );
    const result: unknown = await port.invoke(updateSettingsContract.channel, appWindow, { colorScheme: 'purple' });
    expect(result).toMatchObject({ ok: false, code: IpcErrorCode.InvalidRequest });
  });

  it('refuses unknown fields in a request', async (): Promise<void> => {
    registry.handle(updateSettingsContract, async (): Promise<OrbitSettings> =>
      Promise.resolve({ ...defaultSettings, colorScheme: ColorScheme.Dark }),
    );
    const result: unknown = await port.invoke(updateSettingsContract.channel, appWindow, { isAdmin: true });
    expect(result).toMatchObject({ ok: false, code: IpcErrorCode.InvalidRequest });
  });

  it('reports a failing handler without leaking its error', async (): Promise<void> => {
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => {
      await Promise.resolve();
      throw new Error('disk at /Users/secret is full');
    });
    const result: unknown = await port.invoke(getSettingsContract.channel, appWindow, undefined);
    expect(result).toEqual({ ok: false, code: IpcErrorCode.Failed, message: 'The request failed.' });
  });

  it('waits for the requests being answered, and for those that arrive meanwhile', async (): Promise<void> => {
    const finishers: Array<() => void> = [];
    registry.handle(
      getSettingsContract,
      async (): Promise<OrbitSettings> =>
        new Promise<OrbitSettings>((resolve: (settings: OrbitSettings) => void): void => {
          finishers.push((): void => {
            resolve(defaultSettings);
          });
        }),
    );
    void port.invoke(getSettingsContract.channel, appWindow, undefined);
    let isSettled: boolean = false;
    const settling: Promise<void> = registry.settled().then((): void => {
      isSettled = true;
    });
    // A second request comes in (a window's last save as it closes) before the first is answered.
    void port.invoke(getSettingsContract.channel, appWindow, undefined);
    finishers[0]?.();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(isSettled).toBe(false);
    finishers[1]?.();
    await settling;
    expect(isSettled).toBe(true);
  });

  it('is settled at once when nothing is being answered', async (): Promise<void> => {
    await expect(registry.settled()).resolves.toBeUndefined();
  });

  it('refuses to register a channel twice', (): void => {
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(defaultSettings));
    expect((): void => {
      registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(defaultSettings));
    }).toThrow();
  });

  it('passes a web page only the messages that match their contract', (): void => {
    const received: Array<PageText> = [];
    registry.listenToPages(pageTextContract, (text: PageText): void => {
      received.push(text);
    });
    const listener: PageMessageListener | undefined = port.pageListeners.get(pageTextContract.channel);
    const message: PageMessage = {
      senderId: 9,
      frameUrl: 'https://a.example/',
      isTopFrame: true,
    };
    listener?.(message, { token: 'short' });
    listener?.(message, { token: 'token-0123456789abcdef', text: 'Hello', isTruncated: false });
    expect(received).toEqual([{ token: 'token-0123456789abcdef', text: 'Hello', isTruncated: false }]);
  });

  describe('questions from web pages', (): void => {
    const message: PageMessage = { senderId: 9, frameUrl: 'https://a.example/', isTopFrame: true };

    async function ask(payload: unknown): Promise<unknown> {
      const listener: PageQuestionListener | undefined = port.pageQuestions.get(pagePromptContract.channel);
      if (listener === undefined) {
        throw new Error('Nothing answers.');
      }
      return listener(message, payload);
    }

    it('answers a question that matches its contract', async (): Promise<void> => {
      registry.answerPages(pagePromptContract, async (question: PagePromptQuestion): Promise<string | null> =>
        Promise.resolve(`${question.message}: Ada`),
      );
      expect(await ask({ message: 'Name', value: '' })).toBe('Name: Ada');
    });

    it('refuses a question that does not match, without asking the handler', async (): Promise<void> => {
      let asked: number = 0;
      registry.answerPages(pagePromptContract, async (): Promise<string | null> => {
        asked++;
        return Promise.resolve('yes');
      });
      expect(await ask({ message: 'x'.repeat(20_000), value: '' })).toBeNull();
      expect(await ask({ message: 'Name', value: '', extra: true })).toBeNull();
      expect(await ask('Name')).toBeNull();
      expect(asked).toBe(0);
    });

    it('never leaves the page waiting on a failed handler, or sends it a bad answer', async (): Promise<void> => {
      registry.answerPages(pagePromptContract, async (): Promise<string | null> => {
        await Promise.resolve();
        throw new Error('broken');
      });
      expect(await ask({ message: 'Name', value: '' })).toBeNull();
    });
  });
});
