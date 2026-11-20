import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ActivityPage } from './activity-page';

async function settle(): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

describe('ActivityPage', (): void => {
  it('lists what agents did, and exports it', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    await bridge.ai.sendMessage({
      conversationId: undefined,
      agent: OrbitPartName.Todos,
      text: 'Remind me to stretch',
    });
    await settle();
    const approval: ApprovalRequest | undefined = (await bridge.ai.listApprovals())[0];
    if (approval !== undefined) {
      await bridge.ai.answerApproval({ id: approval.id, decision: ApprovalDecision.Deny });
    }
    await settle();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<ActivityPage> = TestBed.createComponent(ActivityPage);
    await fixture.whenStable();
    await fixture.whenStable();
    const log: string = queryByTestId(fixture, 'activity-log')?.textContent ?? '';
    expect(log).toContain('todos.create-todo');
    expect(log).toContain('Denied');
    queryByTestId(fixture, 'export-csv')?.click();
    await fixture.whenStable();
    expect(bridge.ai.exported).toBe(1);
  });
});
