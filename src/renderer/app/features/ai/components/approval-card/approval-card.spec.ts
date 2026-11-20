import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import { isApprovalId } from '@shared/ai/is-approval-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ApprovalCard } from './approval-card';

function approval(canApproveForConversation: boolean): ApprovalRequest {
  const id: string = 'appr-1';
  if (!isApprovalId(id)) {
    throw new Error('Bad id.');
  }
  return {
    id,
    agent: OrbitPartName.Mail,
    conversationId: undefined,
    actionName: 'mail.send-message',
    actionTitle: 'Send message',
    effect: ActionEffect.Send,
    input: '{\n  "to": "sam@example.com"\n}',
    reasons: ['Sending something always needs your approval, whatever your rules say.'],
    agentNote: 'I will reply to Sam.',
    followsUntrusted: true,
    canApproveForConversation,
    requestedAt: '2026-11-20T09:00:00.000Z',
    expiresAt: '2026-11-20T09:05:00.000Z',
  };
}

describe('ApprovalCard', (): void => {
  let fixture: ComponentFixture<ApprovalCard>;
  const decisions: Array<ApprovalDecision> = [];

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ApprovalCard);
    fixture.componentRef.setInput('approval', approval(false));
    fixture.componentInstance.decided.subscribe((decision: ApprovalDecision): void => {
      decisions.push(decision);
    });
    await fixture.whenStable();
  });

  it('shows the exact input, the agent and why it asks', (): void => {
    expect(queryByTestId(fixture, 'approval-input')?.textContent).toContain('"to": "sam@example.com"');
    const text: string = queryByTestId(fixture, 'approval-mail.send-message')?.textContent ?? '';
    expect(text).toContain('The Mail agent asks to send message');
    expect(text).toContain('always needs your approval');
    expect(text).toContain('After outside content');
  });

  it('offers no approval for the whole conversation when it is not allowed', (): void => {
    expect(queryByTestId(fixture, 'approve-conversation')).toBeUndefined();
    queryByTestId(fixture, 'deny')?.click();
    expect(decisions.at(-1)).toBe(ApprovalDecision.Deny);
  });

  it('offers it when allowed', async (): Promise<void> => {
    fixture.componentRef.setInput('approval', approval(true));
    await fixture.whenStable();
    queryByTestId(fixture, 'approve-conversation')?.click();
    expect(decisions.at(-1)).toBe(ApprovalDecision.ApproveForConversation);
  });
});
