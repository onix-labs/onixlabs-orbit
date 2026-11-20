import { ChangeDetectionStrategy, Component, computed, input, type InputSignal, type Signal } from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';
import { ToolCallStatus } from '@shared/ai/tool-call-status';

const statusLabels: ReadonlyMap<ToolCallStatus, string> = new Map<ToolCallStatus, string>([
  [ToolCallStatus.Succeeded, 'Done'],
  [ToolCallStatus.Failed, 'Failed'],
  [ToolCallStatus.Denied, 'Denied'],
  [ToolCallStatus.TimedOut, 'No answer'],
  [ToolCallStatus.Blocked, 'Blocked'],
  [ToolCallStatus.Stopped, 'Stopped'],
]);

/**
 * One tool call in the transcript: the action, its input, and its result once there is one.
 */
@Component({
  selector: 'app-tool-call-card',
  imports: [Badge, Icon],
  templateUrl: './tool-call-card.html',
  styleUrl: './tool-call-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolCallCard {
  public readonly call: InputSignal<ChatToolCall> = input.required<ChatToolCall>();
  public readonly result: InputSignal<ChatToolResult | undefined> = input<ChatToolResult | undefined>(undefined);

  protected readonly warning: Intent = Intent.Warning;
  protected readonly input: Signal<string> = computed<string>((): string =>
    JSON.stringify(this.call().input, undefined, 2),
  );
  protected readonly status: Signal<string> = computed<string>((): string => {
    const result: ChatToolResult | undefined = this.result();
    return result === undefined ? 'Running' : (statusLabels.get(result.status) ?? result.status);
  });
  protected readonly intent: Signal<Intent> = computed<Intent>((): Intent => {
    const status: ToolCallStatus | undefined = this.result()?.status;
    if (status === undefined) {
      return Intent.Info;
    }
    return status === ToolCallStatus.Succeeded ? Intent.Success : Intent.Danger;
  });
}
