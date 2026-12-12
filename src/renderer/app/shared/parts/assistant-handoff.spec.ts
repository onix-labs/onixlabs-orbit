import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { describe, expect, it } from 'vitest';

import { AssistantHandoff } from './assistant-handoff';

const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Lunch?' };

describe('AssistantHandoff', (): void => {
  it('hands an item over once', (): void => {
    const handoff: AssistantHandoff = new AssistantHandoff();

    handoff.offer(email);

    expect(handoff.take()).toEqual(email);
    expect(handoff.take()).toBeUndefined();
  });

  it('forgets an item when the next Ask has nothing open', (): void => {
    const handoff: AssistantHandoff = new AssistantHandoff();

    handoff.offer(email);
    handoff.offer(undefined);

    expect(handoff.take()).toBeUndefined();
  });

  it('hands a prepared question over with the item, once, for the agent named', (): void => {
    const handoff: AssistantHandoff = new AssistantHandoff();
    const page: AttachedItem = { kind: AttachmentKind.Page, id: 'tab-1', accountId: undefined, title: 'Une page' };

    handoff.offer(page, 'Translate this page into English.', OrbitPartName.Browser);

    expect(handoff.pending()?.question).toBe('Translate this page into English.');
    expect(handoff.takeRequest()).toEqual({
      item: page,
      question: 'Translate this page into English.',
      part: OrbitPartName.Browser,
    });
    expect(handoff.takeRequest()).toBeUndefined();
    expect(handoff.pending()).toBeUndefined();
  });

  it('knows while a view of the assistant is open to take a request', (): void => {
    const handoff: AssistantHandoff = new AssistantHandoff();

    handoff.openReceiver();
    handoff.openReceiver();
    handoff.closeReceiver();

    expect(handoff.isReceiving()).toBe(true);
    handoff.closeReceiver();
    handoff.closeReceiver();
    expect(handoff.isReceiving()).toBe(false);
  });
});
