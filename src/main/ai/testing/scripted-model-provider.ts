import type { ModelRequest } from '../providers/model-request';
import { ModelFinishReason } from '../providers/model-finish-reason';
import { ModelProvider } from '../providers/model-provider';
import type { ModelStreamEvent } from '../providers/model-stream-event';
import { ModelStreamEventKind } from '../providers/model-stream-event-kind';

/**
 * A provider for tests that plays back scripted answers, one per call, and keeps every request it
 * was sent. A script can stand in for a model that has been fooled by injected instructions.
 */
export class ScriptedModelProvider extends ModelProvider {
  public readonly requests: Array<ModelRequest> = [];
  private next: number = 0;

  public constructor(private readonly turns: ReadonlyArray<ReadonlyArray<ModelStreamEvent>>) {
    super();
  }

  public async *stream(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelStreamEvent> {
    this.requests.push(request);
    const turn: ReadonlyArray<ModelStreamEvent> = this.turns[this.next++] ?? [
      { kind: ModelStreamEventKind.Text, text: 'Done.' },
      { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.EndTurn },
    ];
    for (const event of turn) {
      if (signal.aborted) {
        throw new DOMException('The run was stopped.', 'AbortError');
      }
      await Promise.resolve();
      yield event;
    }
  }

  public async listModels(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(['scripted-model']);
  }
}
