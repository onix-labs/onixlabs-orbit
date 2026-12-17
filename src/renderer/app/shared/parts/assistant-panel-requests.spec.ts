import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { describe, expect, it } from 'vitest';

import { AssistantPanelRequests } from './assistant-panel-requests';

const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Lunch?' };

describe('AssistantPanelRequests', (): void => {
  it('counts each ask, and hands its request over once', (): void => {
    const requests: AssistantPanelRequests = new AssistantPanelRequests();

    requests.ask(OrbitPartName.Mail, email);

    expect(requests.asks()).toBe(1);
    expect(requests.take()).toEqual({ part: OrbitPartName.Mail, item: email });
    expect(requests.take()).toBeUndefined();
    expect(requests.pending()).toBeUndefined();
  });

  it('keeps only the latest request when asked again before it was taken', (): void => {
    const requests: AssistantPanelRequests = new AssistantPanelRequests();

    requests.ask(OrbitPartName.Mail, email);
    requests.ask(OrbitPartName.Calendar, undefined);

    expect(requests.asks()).toBe(2);
    expect(requests.take()).toEqual({ part: OrbitPartName.Calendar, item: undefined });
  });

  it('carries a question the part wrote with the request, and whether it goes at once', (): void => {
    const requests: AssistantPanelRequests = new AssistantPanelRequests();

    requests.ask(OrbitPartName.Browser, undefined, { text: 'Translate this page into English.', send: true });

    expect(requests.take()?.question).toEqual({ text: 'Translate this page into English.', send: true });
  });
});
