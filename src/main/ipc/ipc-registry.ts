import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { InvokeContract } from '@shared/ipc/invoke-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { IpcResult } from '@shared/ipc/ipc-result';
import type { PageChannel } from '@shared/ipc/page-channel';
import type { PageMessageContract } from '@shared/ipc/page-message-contract';
import type { PageQuestionContract } from '@shared/ipc/page-question-contract';
import type { ZodSafeParseResult } from 'zod';

import type { AppLogger } from '../logging/app-logger';
import type { InvokeHandler } from './invoke-handler';
import type { IpcInvocation } from './ipc-invocation';
import type { IpcMainPort } from './ipc-main-port';
import type { PageMessage } from './page-message';
import type { PageMessageHandler } from './page-message-handler';
import type { PageQuestionHandler } from './page-question-handler';
import type { TrustedSenderPolicy } from './trusted-sender-policy';

/**
 * Registers each channel once for the whole app. Every request is refused unless it comes from one
 * of Orbit's own windows and matches its contract; every answer is checked against the contract too,
 * so a main-process bug cannot send the renderer something it does not expect.
 */
export class IpcRegistry {
  private readonly channels: Set<IpcChannel | PageChannel> = new Set<IpcChannel | PageChannel>();
  /** The windows' requests being answered now. */
  private readonly answering: Set<Promise<unknown>> = new Set<Promise<unknown>>();

  public constructor(
    private readonly ipcMain: IpcMainPort,
    private readonly senders: TrustedSenderPolicy,
    private readonly logger: AppLogger,
  ) {}

  public handle<TRequest, TResponse>(
    contract: InvokeContract<TRequest, TResponse>,
    handler: InvokeHandler<TRequest, TResponse>,
  ): void {
    this.claim(contract.channel);
    this.ipcMain.handle(
      contract.channel,
      async (invocation: IpcInvocation, payload: unknown): Promise<IpcResult<TResponse>> =>
        this.track(this.answer(contract, handler, invocation, payload)),
    );
  }

  /**
   * Waits until no window's request is being answered, including any that arrive meanwhile:
   * quitting waits for the last saves the windows send as they close.
   */
  public async settled(): Promise<void> {
    while (this.answering.size > 0) {
      await Promise.allSettled([...this.answering]);
    }
  }

  /**
   * Listens to one-way messages from web pages' preloads. Web pages are never trusted senders: a
   * message is dropped unless its payload matches the contract, and the handler is told only which
   * page and frame sent it, to check against what it expects.
   * @param contract The message's contract.
   * @param handler Receives each checked message.
   */
  public listenToPages<TPayload>(contract: PageMessageContract<TPayload>, handler: PageMessageHandler<TPayload>): void {
    this.claim(contract.channel);
    this.ipcMain.listen(contract.channel, (message: PageMessage, payload: unknown): void => {
      const checked: ZodSafeParseResult<TPayload> = contract.payload.safeParse(payload);
      if (!checked.success) {
        this.logger.warn('ipc', `Dropped ${contract.channel} from page ${String(message.senderId)}: it did not match.`);
        return;
      }
      try {
        handler(checked.data, message);
      } catch (error: unknown) {
        this.logger.error('ipc', `${contract.channel} failed.`, error);
      }
    });
  }

  /**
   * Answers questions web pages' preloads wait for. Web pages are never trusted senders: a question
   * that doesn't match the contract, a failed handler and an answer that doesn't match all get the
   * contract's refusal, so the page is never left waiting.
   * @param contract The question's contract.
   * @param handler Answers each checked question.
   */
  public answerPages<TQuestion, TAnswer>(
    contract: PageQuestionContract<TQuestion, TAnswer>,
    handler: PageQuestionHandler<TQuestion, TAnswer>,
  ): void {
    this.claim(contract.channel);
    this.ipcMain.answer(contract.channel, async (message: PageMessage, payload: unknown): Promise<unknown> => {
      const checked: ZodSafeParseResult<TQuestion> = contract.question.safeParse(payload);
      if (!checked.success) {
        this.logger.warn('ipc', `Refused ${contract.channel} from page ${String(message.senderId)}: it did not match.`);
        return contract.refused;
      }
      try {
        const answer: ZodSafeParseResult<TAnswer> = contract.answer.safeParse(await handler(checked.data, message));
        return answer.success ? answer.data : contract.refused;
      } catch (error: unknown) {
        this.logger.error('ipc', `${contract.channel} failed.`, error);
        return contract.refused;
      }
    });
  }

  private claim(channel: IpcChannel | PageChannel): void {
    if (this.channels.has(channel)) {
      throw new Error(`${channel} is already registered.`);
    }
    this.channels.add(channel);
  }

  private async track<T>(answer: Promise<T>): Promise<T> {
    this.answering.add(answer);
    try {
      return await answer;
    } finally {
      this.answering.delete(answer);
    }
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
