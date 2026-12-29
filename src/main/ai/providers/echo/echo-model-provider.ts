import { ChatRole } from '@shared/ai/chat-role';
import type { ChatMessage } from '@shared/ai/chat-message';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import * as z from 'zod';

import { withoutSentLine } from '../../time/without-sent-line';
import { ModelFinishReason } from '../model-finish-reason';
import { ModelProvider } from '../model-provider';
import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import type { ModelTool } from '../model-tool';
import { toWireToolName } from '../to-wire-tool-name';

// `call mail.send-message {"to": …}` asks for that action, so tests can reach the approval gate.
const callPattern: RegExp = /^call (\S+)\s*(\{.*\})?\s*$/s;
// `repeat 10 call todos.list-lists {}` keeps calling it until it has run 10 times, past the step limit.
const repeatPattern: RegExp = /^repeat (\d+) (call .*)$/s;
const inputSchema: z.ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

/**
 * A provider that answers by repeating the user, word by word, with no network. Used only by
 * end-to-end tests of an unpackaged app (`ORBIT_FAKE_AI=1`), so the assistant can be driven
 * without a real service. A message `call <action> <json input>` makes it call that action, if the
 * agent is offered it; once the call is done it says how it ended. `repeat <n> call …` makes the call
 * again and again until it has run n times, so a test can reach the step limit.
 */
export class EchoModelProvider extends ModelProvider {
  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const latest: ChatMessage | undefined = request.messages.at(-1);
    const asked: number = request.messages.findLastIndex(
      (message: ChatMessage): boolean => message.role === ChatRole.User,
    );
    const repeat: RegExpExecArray | null = repeatPattern.exec(
      withoutSentLine(request.messages[asked]?.text ?? '').trim(),
    );
    if (repeat !== null && this.isCall(request, repeat[2] ?? '')) {
      const done: number = request.messages
        .slice(asked)
        .filter((message: ChatMessage): boolean => message.role === ChatRole.Tool).length;
      const times: number = Number(repeat[1]);
      if (done >= times) {
        yield* this.say(`Done after ${String(times)} calls.`, signal);
        return;
      }
      yield* this.call(request, repeat[2] ?? '');
      return;
    }
    if (latest?.role === ChatRole.Tool) {
      yield* this.say(
        latest.toolResults.map((result: ChatToolResult): string => `${result.name} ${result.status}.`).join(' '),
        signal,
      );
      return;
    }
    const last: ChatMessage | undefined = request.messages.findLast(
      (message: ChatMessage): boolean => message.role === ChatRole.User,
    );
    const text: string = withoutSentLine(last?.text ?? '');
    if (this.isCall(request, text)) {
      yield* this.call(request, text);
      return;
    }
    // Pictures reach a provider beside the text, so the echo says how many came, for tests to see.
    const pictures: number = last?.files?.length ?? 0;
    yield* this.say(
      pictures === 0
        ? `You said: ${text}`
        : `You said: ${text} (with ${String(pictures)} picture${pictures === 1 ? '' : 's'})`,
      signal,
    );
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(['echo']);
  }

  private isCall(request: ModelRequest, text: string): boolean {
    const name: string | undefined = callPattern.exec(text.trim())?.[1];
    return request.tools.some((tool: ModelTool): boolean => name !== undefined && tool.name === toWireToolName(name));
  }

  private *call(request: ModelRequest, text: string): Generator<ModelStreamEvent> {
    const call: RegExpExecArray | null = callPattern.exec(text.trim());
    const input: z.ZodSafeParseResult<Readonly<Record<string, unknown>>> = inputSchema.safeParse(
      JSON.parse(call?.[2] ?? '{}'),
    );
    yield {
      kind: ModelStreamEventKind.ToolCall,
      call: {
        id: `echo-${String(request.messages.length)}`,
        name: call?.[1] ?? '',
        input: input.success ? input.data : {},
      },
    };
    yield { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 10, outputTokens: 1, cost: undefined } };
    yield { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse };
  }

  private async *say(text: string, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const words: ReadonlyArray<string> = text.split(' ');
    for (const [index, word] of words.entries()) {
      if (signal.aborted) {
        return;
      }
      await Promise.resolve();
      yield { kind: ModelStreamEventKind.Text, text: index === 0 ? word : ` ${word}` };
    }
    yield { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 10, outputTokens: words.length, cost: undefined } };
    yield { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.EndTurn };
  }
}
