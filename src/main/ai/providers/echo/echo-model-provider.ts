import { ChatRole } from '@shared/ai/chat-role';
import type { ChatMessage } from '@shared/ai/chat-message';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import { z } from 'zod';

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
const inputSchema: z.ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

/**
 * A provider that answers by repeating the user, word by word, with no network. Used only by
 * end-to-end tests of an unpackaged app (`ORBIT_FAKE_AI=1`), so the assistant can be driven
 * without a real service. A message `call <action> <json input>` makes it call that action, if the
 * agent is offered it; once the call is done it says how it ended.
 */
export class EchoModelProvider extends ModelProvider {
  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const latest: ChatMessage | undefined = request.messages.at(-1);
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
    const call: RegExpExecArray | null = callPattern.exec(text.trim());
    const name: string | undefined = call?.[1];
    const isOffered: boolean = request.tools.some(
      (tool: ModelTool): boolean => name !== undefined && tool.name === toWireToolName(name),
    );
    if (name !== undefined && isOffered) {
      const input: z.ZodSafeParseResult<Readonly<Record<string, unknown>>> = inputSchema.safeParse(
        JSON.parse(call?.[2] ?? '{}'),
      );
      yield {
        kind: ModelStreamEventKind.ToolCall,
        call: { id: `echo-${String(request.messages.length)}`, name, input: input.success ? input.data : {} },
      };
      yield { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 10, outputTokens: 1, cost: undefined } };
      yield { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse };
      return;
    }
    yield* this.say(`You said: ${text}`, signal);
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(['echo']);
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
