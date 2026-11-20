import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { ColorScheme } from '@shared/models/color-scheme';
import { defaultSettings } from '@shared/models/default-settings';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';
import { describe, expect, it } from 'vitest';

import { createInvoker } from './create-invoker';
import type { Invoker } from './invoker';
import type { IpcEventHandler } from './ipc-event-handler';
import type { IpcRendererPort } from './ipc-renderer-port';

class ScriptedPort implements IpcRendererPort {
  public sent: number = 0;

  public constructor(private readonly reply: unknown) {}

  public async invoke(_channel: IpcChannel, _payload: unknown): Promise<unknown> {
    this.sent++;
    return Promise.resolve(this.reply);
  }

  public on(_channel: IpcChannel, _handler: IpcEventHandler): Unsubscribe {
    return (): void => undefined;
  }
}

describe('createInvoker', (): void => {
  it('answers with the value of a successful response', async (): Promise<void> => {
    const get: Invoker<undefined, OrbitSettings> = createInvoker(
      new ScriptedPort({ ok: true, value: defaultSettings }),
      getSettingsContract,
    );
    await expect(get(undefined)).resolves.toEqual(defaultSettings);
  });

  it('rejects with the failure code the main process sent', async (): Promise<void> => {
    const get: Invoker<undefined, OrbitSettings> = createInvoker(
      new ScriptedPort({ ok: false, code: IpcErrorCode.UntrustedSender, message: 'no' }),
      getSettingsContract,
    );
    await expect(get(undefined)).rejects.toMatchObject({ code: IpcErrorCode.UntrustedSender });
  });

  it('rejects a response that breaks the contract', async (): Promise<void> => {
    const get: Invoker<undefined, OrbitSettings> = createInvoker(
      new ScriptedPort({ ok: true, value: { colorScheme: 'purple' } }),
      getSettingsContract,
    );
    await expect(get(undefined)).rejects.toMatchObject({ code: IpcErrorCode.Failed });
  });

  it('does not send a request that breaks the contract', async (): Promise<void> => {
    const port: ScriptedPort = new ScriptedPort({ ok: true, value: defaultSettings });
    const update: Invoker<SettingsUpdate, OrbitSettings> = createInvoker(port, updateSettingsContract);
    await expect(update({ homePage: 'not a url', colorScheme: ColorScheme.Dark })).rejects.toMatchObject({
      code: IpcErrorCode.InvalidRequest,
    });
    expect(port.sent).toBe(0);
  });
});
