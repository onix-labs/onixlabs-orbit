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
});
