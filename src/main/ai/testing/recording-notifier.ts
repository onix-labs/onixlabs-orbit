import type { AgentEvent } from '@shared/ai/agent-event';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { OllamaProgress } from '@shared/ai/ollama-progress';
import type { Suggestion } from '@shared/ai/suggestion';

import { AiNotifier } from '../ai-notifier';

/**
 * An {@link AiNotifier} that keeps what it was told, and lets a test act on approval requests as
 * they appear, as a user would.
 */
export class RecordingNotifier extends AiNotifier {
  public readonly events: Array<AgentEvent> = [];
  public readonly progress: Array<OllamaProgress> = [];
  public approvals: ReadonlyArray<ApprovalRequest> = [];
  public suggestions: ReadonlyArray<Suggestion> = [];
  public budget: BackgroundBudgetStatus | undefined = undefined;
  public onApprovals: (approvals: ReadonlyArray<ApprovalRequest>) => void = (): void => undefined;

  public agentEvent(event: AgentEvent): void {
    this.events.push(event);
  }

  public approvalsChanged(approvals: ReadonlyArray<ApprovalRequest>): void {
    this.approvals = approvals;
    this.onApprovals(approvals);
  }

  public suggestionsChanged(suggestions: ReadonlyArray<Suggestion>): void {
    this.suggestions = suggestions;
  }

  public ollamaProgress(progress: OllamaProgress): void {
    this.progress.push(progress);
  }

  public backgroundBudgetChanged(status: BackgroundBudgetStatus): void {
    this.budget = status;
  }
}
