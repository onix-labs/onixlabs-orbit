import { TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import { BudgetUnit } from '@shared/ai/budget-unit';
import { describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { AssistantState } from './assistant-state';

describe('AssistantState', (): void => {
  it('follows approvals as agents ask, and answers them', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const state: AssistantState = TestBed.inject(AssistantState);
    await state.start();
    expect(state.suggestions()).toHaveLength(1);
    await bridge.ai.sendMessage({
      conversationId: undefined,
      agent: OrbitPartName.Todos,
      text: 'remind me to buy milk',
    });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    const waiting: ReadonlyArray<ApprovalRequest> = state.approvals();
    expect(waiting.map((approval: ApprovalRequest): string => approval.actionName)).toEqual(['todos.create-todo']);
    const first: ApprovalRequest | undefined = waiting[0];
    if (first !== undefined) {
      await state.answer(first.id, ApprovalDecision.ApproveOnce);
    }
    expect(state.approvals()).toEqual([]);
  });

  it('follows the background budget, and pauses when it is set below today’s spend', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const state: AssistantState = TestBed.inject(AssistantState);
    await state.start();
    expect(state.budget()?.isPaused).toBe(false);

    await bridge.ai.setBackgroundBudget({ unit: BudgetUnit.Tokens, daily: 1000, monthly: undefined });

    expect(state.budget()?.isPaused).toBe(true);
  });
});
