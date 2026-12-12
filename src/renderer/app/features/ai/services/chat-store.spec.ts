import { TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ApprovalDecision } from '@shared/ai/approval-decision';
import type { ApprovalRequest } from '@shared/ai/approval-request';
import { describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { ChatStore } from './chat-store';
import type { TranscriptItem } from './transcript-item';

async function settle(): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

function lines(store: ChatStore): ReadonlyArray<string> {
  return store
    .transcript()
    .map((item: TranscriptItem): string => `${item.kind}:${item.text || (item.call?.name ?? '')}`);
}

describe('ChatStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: ChatStore;

  async function create(): Promise<void> {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [ChatStore, { provide: OrbitBridge, useValue: bridge }] });
    store = TestBed.inject(ChatStore);
    await store.start(OrbitPartName.Mail);
  }

  it('sends a message and shows the streamed answer, then the saved one', async (): Promise<void> => {
    await create();
    await store.send('Hello');
    await settle();
    expect(store.running()).toBe(false);
    expect(lines(store)).toEqual([
      'user:Hello',
      'assistant:You asked the Email agent: “Hello”. This is the preview agent; connect a real AI in Assistant settings.',
    ]);
    expect(store.conversations()).toHaveLength(1);
    expect(store.isShortened()).toBe(false);
  });

  it('shows a tool call waiting for approval, then its result', async (): Promise<void> => {
    await create();
    await store.send('Remind me to buy milk');
    await settle();
    expect(store.running()).toBe(true);
    expect(lines(store)).toContain('tool:todos.create-todo');
    const approval: ApprovalRequest | undefined = (await bridge.ai.listApprovals())[0];
    expect(approval?.actionName).toBe('todos.create-todo');
    if (approval !== undefined) {
      await bridge.ai.answerApproval({ id: approval.id, decision: ApprovalDecision.ApproveOnce });
    }
    await settle();
    expect(store.running()).toBe(false);
    expect(lines(store).at(-1)).toBe('assistant:Added it to your to-dos.');
  });
});
