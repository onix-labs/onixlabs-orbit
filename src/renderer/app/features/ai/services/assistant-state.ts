import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalId } from '@shared/ai/approval-id';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionId } from '@shared/ai/suggestion-id';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/**
 * The approvals waiting for the user and the agents' open suggestions, for the whole window. The
 * shell's approval tray shows them wherever the user is.
 */
@Injectable({ providedIn: 'root' })
export class AssistantState {
  private readonly pending: WritableSignal<ReadonlyArray<ApprovalRequest>> = signal<ReadonlyArray<ApprovalRequest>>([]);
  private readonly open: WritableSignal<ReadonlyArray<Suggestion>> = signal<ReadonlyArray<Suggestion>>([]);
  private isStarted: boolean = false;

  public readonly approvals: Signal<ReadonlyArray<ApprovalRequest>> = this.pending.asReadonly();
  public readonly suggestions: Signal<ReadonlyArray<Suggestion>> = this.open.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.ai.onApprovalsChanged((approvals: ReadonlyArray<ApprovalRequest>): void => {
      this.pending.set(approvals);
    });
    this.bridge.ai.onSuggestionsChanged((suggestions: ReadonlyArray<Suggestion>): void => {
      this.open.set(suggestions);
    });
    const [approvals, suggestions] = await Promise.all([
      this.bridge.ai.listApprovals(),
      this.bridge.ai.listSuggestions({ includeClosed: false }),
    ]);
    this.pending.set(approvals);
    this.open.set(suggestions);
  }

  public async answer(id: ApprovalId, decision: ApprovalDecision): Promise<void> {
    this.pending.set(await this.bridge.ai.answerApproval({ id, decision }));
  }

  public async accept(id: SuggestionId): Promise<void> {
    await this.bridge.ai.acceptSuggestion({ id });
    await this.refreshSuggestions();
  }

  public async dismiss(id: SuggestionId): Promise<void> {
    await this.bridge.ai.dismissSuggestion({ id });
    await this.refreshSuggestions();
  }

  private async refreshSuggestions(): Promise<void> {
    this.open.set(await this.bridge.ai.listSuggestions({ includeClosed: false }));
  }
}
