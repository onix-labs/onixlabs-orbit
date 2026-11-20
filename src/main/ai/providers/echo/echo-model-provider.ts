import { ChatRole } from '@shared/ai/chat-role';
import type { ChatMessage } from '@shared/ai/chat-message';

import { ModelFinishReason } from '../model-finish-reason';
import { ModelProvider } from '../model-provider';
import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';

/**
 * A provider that answers by repeating the user, word by word, with no network. Used only by
 * end-to-end tests of an unpackaged app (`ORBIT_FAKE_AI=1`), so the assistant can be driven
 * without a real service.
 */
export class EchoModelProvider extends ModelProvider {
  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    const last: ChatMessage | undefined = request.messages.findLast(
      (message: ChatMessage): boolean => message.role === ChatRole.User,
    );
    const words: ReadonlyArray<string> = `You said: ${last?.text ?? ''}`.split(' ');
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

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(['echo']);
  }
}
