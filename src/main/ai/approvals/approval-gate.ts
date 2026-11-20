import { ActionEffect } from '@shared/actions/action-effect';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { ActionPolicy } from '@shared/ai/action-policy';
import { ActivityDecision } from '@shared/ai/activity-decision';
import type { ApprovalAnswer } from '@shared/ai/approval-answer';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalId } from '@shared/ai/approval-id';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ConversationId } from '@shared/ai/conversation-id';

import type { AiNotifier } from '../ai-notifier';
import type { IdSource } from '../ids/id-source';
import type { ActionPolicies } from '../policy/action-policies';
import type { CancelTimer } from '../time/cancel-timer';
import type { Clock } from '../time/clock';
import type { Authorisation } from './authorisation';
import type { AuthorisationRequest } from './authorisation-request';

interface PendingApproval {
  readonly request: ApprovalRequest;
  readonly settle: (authorisation: Authorisation) => void;
}

const effectWords: ReadonlyMap<ActionEffect, string> = new Map<ActionEffect, string>([
  [ActionEffect.Send, 'Sending something'],
  [ActionEffect.Delete, 'Deleting something'],
  [ActionEffect.Book, 'Booking something'],
  [ActionEffect.Pay, 'Paying for something'],
  [ActionEffect.Share, 'Sharing something'],
]);

const defaultTimeoutMs: number = 5 * 60 * 1000;

/**
 * Decides whether an agent may run an action, asking the user when it must. The rules, in order:
 *
 * 1. A denied action never runs.
 * 2. Anything that sends, deletes, books, pays or shares always asks, and cannot be approved for a
 *    whole conversation.
 * 3. Once a conversation holds untrusted content, nothing but an allowed read runs without asking,
 *    and conversation-wide approvals stop counting: the content could have told the agent to act.
 * 4. Otherwise an allowed action runs, and an action approved for this conversation runs again.
 * 5. Everything else asks. No answer within the time-out is a no.
 */
export class ApprovalGate {
  private readonly pending: Map<ApprovalId, PendingApproval> = new Map<ApprovalId, PendingApproval>();
  private readonly grants: Map<ConversationId, Set<string>> = new Map<ConversationId, Set<string>>();

  public constructor(
    private readonly policies: ActionPolicies,
    private readonly ids: IdSource,
    private readonly clock: Clock,
    private readonly notifier: AiNotifier,
    private readonly timeoutMs: number = defaultTimeoutMs,
  ) {}

  public async authorise(request: AuthorisationRequest, signal: AbortSignal): Promise<Authorisation> {
    const action: string = request.action.name;
    const policy: ActionPolicy = this.policies.effective(request.action);
    if (policy === ActionPolicy.Deny) {
      return { allowed: false, decision: ActivityDecision.Blocked };
    }
    const locked: boolean = alwaysNeedsApproval(request.action.effect);
    const isRead: boolean = request.action.effect === ActionEffect.Read;
    if (!locked && policy === ActionPolicy.Allow && (isRead || !request.followsUntrusted)) {
      return { allowed: true, decision: ActivityDecision.AllowedByPolicy };
    }
    const conversation: ConversationId | undefined = request.conversationId;
    if (
      !locked &&
      !request.followsUntrusted &&
      conversation !== undefined &&
      this.grants.get(conversation)?.has(action) === true
    ) {
      return { allowed: true, decision: ActivityDecision.ApprovedForConversation };
    }
    return this.ask(request, locked, policy, signal);
  }

  public list(): ReadonlyArray<ApprovalRequest> {
    return [...this.pending.values()].map((pending: PendingApproval): ApprovalRequest => pending.request);
  }

  public answer(answer: ApprovalAnswer): ReadonlyArray<ApprovalRequest> {
    const pending: PendingApproval | undefined = this.pending.get(answer.id);
    if (pending === undefined) {
      return this.list();
    }
    const request: ApprovalRequest = pending.request;
    if (answer.decision === ApprovalDecision.Deny) {
      pending.settle({ allowed: false, decision: ActivityDecision.Denied });
    } else if (
      answer.decision === ApprovalDecision.ApproveForConversation &&
      request.canApproveForConversation &&
      request.conversationId !== undefined
    ) {
      const granted: Set<string> = this.grants.get(request.conversationId) ?? new Set<string>();
      granted.add(request.actionName);
      this.grants.set(request.conversationId, granted);
      pending.settle({ allowed: true, decision: ActivityDecision.ApprovedForConversation });
    } else {
      pending.settle({ allowed: true, decision: ActivityDecision.ApprovedOnce });
    }
    return this.list();
  }

  public forget(conversationId: ConversationId): void {
    this.grants.delete(conversationId);
  }

  private async ask(
    request: AuthorisationRequest,
    locked: boolean,
    policy: ActionPolicy,
    signal: AbortSignal,
  ): Promise<Authorisation> {
    if (signal.aborted) {
      return { allowed: false, decision: ActivityDecision.Stopped };
    }
    const now: Date = this.clock.now();
    const id: ApprovalId = this.ids.approval();
    const approval: ApprovalRequest = {
      id,
      agent: request.agent,
      conversationId: request.conversationId,
      actionName: request.action.name,
      actionTitle: request.action.title,
      effect: request.action.effect,
      input: request.input === undefined ? '' : JSON.stringify(request.input, undefined, 2),
      reasons: this.reasons(request, locked, policy),
      agentNote: request.agentNote.slice(0, 1000),
      followsUntrusted: request.followsUntrusted,
      canApproveForConversation: !locked && !request.followsUntrusted && request.conversationId !== undefined,
      requestedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + this.timeoutMs).toISOString(),
    };
    return new Promise<Authorisation>((resolve: (authorisation: Authorisation) => void): void => {
      let cancelTimer: CancelTimer = (): void => undefined;
      const onAbort: () => void = (): void => {
        settle({ allowed: false, decision: ActivityDecision.Stopped });
      };
      const settle: (authorisation: Authorisation) => void = (authorisation: Authorisation): void => {
        if (!this.pending.delete(id)) {
          return;
        }
        cancelTimer();
        signal.removeEventListener('abort', onAbort);
        resolve(authorisation);
        this.notifier.approvalsChanged(this.list());
      };
      this.pending.set(id, { request: approval, settle });
      cancelTimer = this.clock.schedule((): void => {
        settle({ allowed: false, decision: ActivityDecision.TimedOut });
      }, this.timeoutMs);
      signal.addEventListener('abort', onAbort);
      this.notifier.approvalsChanged(this.list());
    });
  }

  private reasons(request: AuthorisationRequest, locked: boolean, policy: ActionPolicy): ReadonlyArray<string> {
    const reasons: Array<string> = [];
    if (locked) {
      reasons.push(
        `${effectWords.get(request.action.effect) ?? 'This'} always needs your approval, whatever your rules say.`,
      );
    }
    if (request.followsUntrusted) {
      reasons.push(
        'The agent has read content from outside Orbit, such as an email or a web page, which could hide instructions meant to trick it.',
      );
    }
    if (!locked && policy === ActionPolicy.Ask) {
      reasons.push('Your rules say to ask before this action.');
    }
    return reasons;
  }
}
