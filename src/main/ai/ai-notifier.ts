import type { AgentEvent } from '@shared/ai/agent-event';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { OllamaProgress } from '@shared/ai/ollama-progress';
import type { Suggestion } from '@shared/ai/suggestion';

/**
 * Where the AI engine tells windows what happened. Behind an abstraction so the engine is tested
 * without windows.
 */
export abstract class AiNotifier {
  public abstract agentEvent(event: AgentEvent): void;

  public abstract approvalsChanged(approvals: ReadonlyArray<ApprovalRequest>): void;

  public abstract suggestionsChanged(suggestions: ReadonlyArray<Suggestion>): void;

  public abstract ollamaProgress(progress: OllamaProgress): void;

  public abstract backgroundBudgetChanged(status: BackgroundBudgetStatus): void;
}
