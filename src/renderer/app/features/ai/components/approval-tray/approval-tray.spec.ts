import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { OpenOverlays } from '../../../../shared/overlays/open-overlays';
import { ApprovalTray } from './approval-tray';

async function settle(): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

describe('ApprovalTray', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<ApprovalTray>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(ApprovalTray);
    await fixture.whenStable();
  });

  it('stays hidden until an agent asks, then opens with the request', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'approval-button')).toBeUndefined();
    await bridge.ai.sendMessage({
      conversationId: undefined,
      agent: OrbitPartName.Todos,
      text: 'Remind me to call Sam',
    });
    await settle();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'approval-button')?.textContent).toContain('1 waiting for your approval');
    expect(queryByTestId(fixture, 'approval-todos.create-todo')).toBeDefined();
    // The open panel reaches over the page area, so a web page steps aside for it.
    expect(TestBed.inject(OpenOverlays).isOpen()).toBe(true);
    queryByTestId(fixture, 'approve-once')?.click();
    await settle();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'approval-button')).toBeUndefined();
    expect(TestBed.inject(OpenOverlays).isOpen()).toBe(false);
  });
});
