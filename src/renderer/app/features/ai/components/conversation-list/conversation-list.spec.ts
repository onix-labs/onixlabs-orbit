import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import { isConversationId } from '@shared/ai/is-conversation-id';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ConversationList } from './conversation-list';

describe('ConversationList', (): void => {
  it('lists conversations, marks woken ones, and says which was picked', async (): Promise<void> => {
    const raw: string = 'conv-1';
    if (!isConversationId(raw)) {
      throw new Error('Bad id.');
    }
    const id: ConversationId = raw;
    const fixture: ComponentFixture<ConversationList> = TestBed.createComponent(ConversationList);
    fixture.componentRef.setInput('conversations', [
      {
        id,
        agent: OrbitPartName.Mail,
        title: 'New mail (2)',
        origin: ConversationOrigin.Wake,
        updatedAt: '',
        isShortened: false,
        isRunning: false,
      },
    ]);
    const picked: Array<ConversationId> = [];
    fixture.componentInstance.selected.subscribe((value: ConversationId): void => {
      picked.push(value);
    });
    await fixture.whenStable();
    const item: HTMLElement | undefined = queryByTestId(fixture, 'conversation-conv-1');
    expect(item?.textContent).toContain('Woken');
    item?.querySelector('button')?.click();
    expect(picked).toEqual([id]);
  });
});
