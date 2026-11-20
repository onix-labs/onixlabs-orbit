import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { InvokeContract } from '@shared/ipc/invoke-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { IpcResult } from '@shared/ipc/ipc-result';
import type { ZodSafeParseResult } from 'zod';

import type { AppLogger } from '../logging/app-logger';
import type { InvokeHandler } from './invoke-handler';
import type { IpcInvocation } from './ipc-invocation';
import type { IpcMainPort } from './ipc-main-port';
import type { TrustedSenderPolicy } from './trusted-sender-policy';

/**
 * Registers each channel once for the whole app. Every request is refused unless it comes from one
 * of Orbit's own windows and matches its contract; every answer is checked against the contract too,
 * so a main-process bug cannot send the renderer something it does not expect.
 */
export class IpcRegistry {
  private readonly channels: Set<IpcChannel> = new Set<IpcChannel>();

  public constructor(
    private readonly ipcMain: IpcMainPort,
    private readonly senders: TrustedSenderPolicy,
    private readonly logger: AppLogger,
  ) {}

  public handle<TRequest, TResponse>(
    contract: InvokeContract<TRequest, TResponse>,
    handler: InvokeHandler<TRequest, TResponse>,
  ): void {
    if (this.channels.has(contract.channel)) {
      throw new Error(`${contract.channel} is already registered.`);
    }
    this.channels.add(contract.channel);
    this.ipcMain.handle(
      contract.channel,
      async (invocation: IpcInvocation, payload: unknown): Promise<IpcResult<TResponse>> =>
        this.answer(contract, handler, invocation, payload),
    );
  }

  private async answer<TRequest, TResponse>(
    contract: InvokeContract<TRequest, TResponse>,
    handler: InvokeHandler<TRequest, TResponse>,
    invocation: IpcInvocation,
    payload: unknown,
  ): Promise<IpcResult<TResponse>> {
    if (!this.senders.isTrusted(invocation)) {
      this.logger.warn('ipc', `Refused ${contract.channel} from ${invocation.senderUrl ?? 'an unknown frame'}.`);
      return { ok: false, code: IpcErrorCode.UntrustedSender, message: 'The sender is not trusted.' };
    }
    const request: ZodSafeParseResult<TRequest> = contract.request.safeParse(payload);
    if (!request.success) {
      this.logger.warn('ipc', `Refused ${contract.channel}: ${request.error.message}`);
      return { ok: false, code: IpcErrorCode.InvalidRequest, message: 'The request is not valid.' };
    }
    try {
      const response: TResponse = await handler(request.data, invocation);
      return { ok: true, value: contract.response.parse(response) };
    } catch (error: unknown) {
      this.logger.error('ipc', `${contract.channel} failed.`, error);
      return { ok: false, code: IpcErrorCode.Failed, message: 'The request failed.' };
    }
  }
}
