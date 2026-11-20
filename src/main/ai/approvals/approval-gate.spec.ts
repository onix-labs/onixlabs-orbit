import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActionPolicy } from '@shared/ai/action-policy';
import { ActivityDecision } from '@shared/ai/activity-decision';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import type { ConversationId } from '@shared/ai/conversation-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { AiTestBed } from '../testing/ai-test-bed';
import type { Authorisation } from './authorisation';

describe('ApprovalGate', (): void => {
  let bed: AiTestBed;
  let conversation: ConversationId;
  const signal: AbortSignal = new AbortController().signal;

  function action(name: string): ActionSummary {
    const summary: ActionSummary | undefined = bed.registry.get(name)?.summary;
    if (summary === undefined) {
      throw new Error(`${name} is missing.`);
    }
    return summary;
  }

  async function authorise(name: string, followsUntrusted: boolean): Promise<Authorisation> {
    return bed.gate.authorise(
      {
        agent: OrbitPartName.Mail,
        conversationId: conversation,
        action: action(name),
        input: {},
        followsUntrusted,
        agentNote: '',
      },
      signal,
    );
  }

  function answerWith(decision: ApprovalDecision): Array<ApprovalRequest> {
    const asked: Array<ApprovalRequest> = [];
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      const first: ApprovalRequest | undefined = approvals[0];
      if (first !== undefined) {
        asked.push(first);
        bed.gate.answer({ id: first.id, decision });
      }
    };
    return asked;
  }

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
    conversation = bed.ids.conversation();
  });

  it('lets reads run without asking', async (): Promise<void> => {
    await expect(authorise('mail.read-message', true)).resolves.toEqual({
      allowed: true,
      decision: ActivityDecision.AllowedByPolicy,
    });
  });

  it('asks before a change by default, and shows the exact input and why', async (): Promise<void> => {
    const asked: Array<ApprovalRequest> = answerWith(ApprovalDecision.ApproveOnce);
    await bed.gate.authorise(
      {
        agent: OrbitPartName.Todos,
        conversationId: conversation,
        action: action('todos.create-todo'),
        input: { title: 'Buy milk' },
        followsUntrusted: false,
        agentNote: 'I will add it.',
      },
      signal,
    );
    expect(asked[0]).toMatchObject({
      actionName: 'todos.create-todo',
      agent: OrbitPartName.Todos,
      input: '{\n  "title": "Buy milk"\n}',
      agentNote: 'I will add it.',
      reasons: ['Your rules say to ask before this action.'],
      canApproveForConversation: true,
    });
  });

  it('always asks before a send, never offers approval for the conversation, and refuses an allow rule', async (): Promise<void> => {
    await expect(bed.policies.set('mail.send-message', ActionPolicy.Allow)).rejects.toThrow('always needs approval');
    const asked: Array<ApprovalRequest> = answerWith(ApprovalDecision.ApproveForConversation);
    await expect(authorise('mail.send-message', false)).resolves.toEqual({
      allowed: true,
      decision: ActivityDecision.ApprovedOnce,
    });
    await authorise('mail.send-message', false);
    expect(asked).toHaveLength(2);
    expect(asked[0]?.canApproveForConversation).toBe(false);
    expect(asked[0]?.effect).toBe(ActionEffect.Send);
  });

  it('remembers approval for the conversation, but not once it holds untrusted content', async (): Promise<void> => {
    const asked: Array<ApprovalRequest> = answerWith(ApprovalDecision.ApproveForConversation);
    await authorise('todos.create-todo', false);
    await expect(authorise('todos.create-todo', false)).resolves.toEqual({
      allowed: true,
      decision: ActivityDecision.ApprovedForConversation,
    });
    expect(asked).toHaveLength(1);
    await authorise('todos.create-todo', true);
    expect(asked).toHaveLength(2);
    expect(asked[1]?.canApproveForConversation).toBe(false);
  });

  it('asks even for an allowed change once the conversation holds untrusted content', async (): Promise<void> => {
    await bed.policies.set('todos.create-todo', ActionPolicy.Allow);
    await expect(authorise('todos.create-todo', false)).resolves.toMatchObject({ allowed: true });
    const asked: Array<ApprovalRequest> = answerWith(ApprovalDecision.Deny);
    await expect(authorise('todos.create-todo', true)).resolves.toEqual({
      allowed: false,
      decision: ActivityDecision.Denied,
    });
    expect(asked[0]?.reasons[0]).toContain('outside Orbit');
  });

  it('blocks denied actions without asking', async (): Promise<void> => {
    await bed.policies.set('mail.delete-message', ActionPolicy.Deny);
    await expect(authorise('mail.delete-message', false)).resolves.toEqual({
      allowed: false,
      decision: ActivityDecision.Blocked,
    });
    expect(bed.notifier.approvals).toEqual([]);
  });

  it('says no when the user does not answer in time', async (): Promise<void> => {
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      if (approvals.length > 0) {
        bed.clock.advance(60_000);
      }
    };
    await expect(authorise('mail.send-message', false)).resolves.toEqual({
      allowed: false,
      decision: ActivityDecision.TimedOut,
    });
    expect(bed.gate.list()).toEqual([]);
  });

  it('says no when the run is stopped while it waits', async (): Promise<void> => {
    const controller: AbortController = new AbortController();
    bed.notifier.onApprovals = (approvals: ReadonlyArray<ApprovalRequest>): void => {
      if (approvals.length > 0) {
        controller.abort();
      }
    };
    await expect(
      bed.gate.authorise(
        {
          agent: OrbitPartName.Mail,
          conversationId: conversation,
          action: action('mail.send-message'),
          input: {},
          followsUntrusted: false,
          agentNote: '',
        },
        controller.signal,
      ),
    ).resolves.toEqual({ allowed: false, decision: ActivityDecision.Stopped });
  });
});
