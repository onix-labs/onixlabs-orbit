import type { AgentEvent } from '@shared/ai/agent-event';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { OllamaProgress } from '@shared/ai/ollama-progress';
import type { Suggestion } from '@shared/ai/suggestion';
import { agentEventContract } from '@shared/ipc/contracts/agent-event-contract';
import { approvalsChangedContract } from '@shared/ipc/contracts/approvals-changed-contract';
import { backgroundBudgetChangedContract } from '@shared/ipc/contracts/background-budget-changed-contract';
import { ollamaProgressContract } from '@shared/ipc/contracts/ollama-progress-contract';
import { suggestionsChangedContract } from '@shared/ipc/contracts/suggestions-changed-contract';

import type { EventPublisher } from '../ipc/event-publisher';
import { AiNotifier } from './ai-notifier';

/**
 * {@link AiNotifier} that pushes every event to every Orbit window, so an approval prompt reaches
 * the user whichever window and part they are in.
 */
export class PublisherAiNotifier extends AiNotifier {
  public constructor(private readonly events: EventPublisher) {
    super();
  }

  public agentEvent(event: AgentEvent): void {
    this.events.publish(agentEventContract, event);
  }

  public approvalsChanged(approvals: ReadonlyArray<ApprovalRequest>): void {
    this.events.publish(approvalsChangedContract, approvals);
  }

  public suggestionsChanged(suggestions: ReadonlyArray<Suggestion>): void {
    this.events.publish(suggestionsChangedContract, suggestions);
  }

  public ollamaProgress(progress: OllamaProgress): void {
    this.events.publish(ollamaProgressContract, progress);
  }

  public backgroundBudgetChanged(status: BackgroundBudgetStatus): void {
    this.events.publish(backgroundBudgetChangedContract, status);
  }
}
