import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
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
import { TrustedSenderPolicy } from './trusted-sender-policy';

class MemoryIpcMainPort extends IpcMainPort {
  public readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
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

  it('refuses to register a channel twice', (): void => {
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(defaultSettings));
    expect((): void => {
      registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(defaultSettings));
    }).toThrow();
  });
});
