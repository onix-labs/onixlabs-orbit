import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { AssistantPanelWidths } from '@shared/models/assistant-panel-widths';
import { describe, expect, it, vi } from 'vitest';

import { PrivateTestWindow } from '../../../../../../testing/private-test-window';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PrivateWindow } from '../../../../core/platform/private-window';
import { AssistantPanelRequests } from '../../../../shared/parts/assistant-panel-requests';
import { PrivateSharingConsent } from '../../services/private-sharing-consent';
import { AssistantPanel } from './assistant-panel';

const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Quarterly numbers' };
const page: AttachedItem = { kind: AttachmentKind.Page, id: 't1', accountId: undefined, title: 'Orbit docs' };

async function settle(fixture: ComponentFixture<AssistantPanel>): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
  await fixture.whenStable();
}

function configure(bridge: PreviewOrbitBridge): void {
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
}

async function create(part: OrbitPartName | undefined): Promise<ComponentFixture<AssistantPanel>> {
  const fixture: ComponentFixture<AssistantPanel> = TestBed.createComponent(AssistantPanel);
  fixture.componentRef.setInput('part', part);
  await settle(fixture);
  return fixture;
}

function agentShown(fixture: ComponentFixture<AssistantPanel>): string | undefined {
  return queryByTestId(fixture, 'panel-agent-picker')?.querySelector('select')?.value;
}

function type(fixture: ComponentFixture<AssistantPanel>, text: string): void {
  const textarea: HTMLTextAreaElement | null | undefined = queryByTestId(fixture, 'composer')?.querySelector(
    'textarea',
  );
  if (textarea === null || textarea === undefined) {
    throw new Error('No message box.');
  }
  textarea.value = text;
  textarea.dispatchEvent(new Event('input'));
}

describe('AssistantPanel', (): void => {
  it('opens on the agent of the part beside it, and chats with it', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Notes);
    expect(agentShown(fixture)).toBe(OrbitPartName.Notes);

    type(fixture, 'What is new?');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe('What is new?');
    expect(queryByTestId(fixture, 'message-assistant')?.textContent).toContain('You asked the Notes agent');
  });

  it('takes the Ask that opened it: the part’s agent, with what was open attached', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Mail, email);

    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Browser);

    expect(agentShown(fixture)).toBe(OrbitPartName.Mail);
    expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Quarterly numbers');
    expect(TestBed.inject(AssistantPanelRequests).pending()).toBeUndefined();
  });

  it('answers an Ask while open, keeping the conversation when the agent is the same', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Browser);
    type(fixture, 'Hello');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page);
    await settle(fixture);

    expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Orbit docs');
    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe('Hello');

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Calendar, undefined);
    await settle(fixture);

    expect(agentShown(fixture)).toBe(OrbitPartName.Calendar);
    expect(queryByTestId(fixture, 'attachment-chip')).toBeUndefined();
    expect(queryByTestId(fixture, 'message-user')).toBeUndefined();
  });

  it('puts a question the part wrote in the box, with the page attached, to send or change', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Mail);
    const question: string = 'What does this page say about pricing?';

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: question, send: false });
    await settle(fixture);

    expect(agentShown(fixture)).toBe(OrbitPartName.Browser);
    expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Orbit docs');
    expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe(question);
    expect(queryByTestId(fixture, 'message-user')).toBeUndefined();

    // An Ask without a question leaves what is in the box.
    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page);
    await settle(fixture);
    expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe(question);
  });

  it('sends a question the part says goes at once, with the page, in a new conversation', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    configure(bridge);
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Browser);
    type(fixture, 'Hello');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);
    const question: string = 'Translate this page into British English.';

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: question, send: true });
    await settle(fixture);

    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe(question);
    expect(queryByTestId(fixture, 'message-attachment')?.textContent).toContain('Orbit docs');
    expect(queryByTestId(fixture, 'attachment-chip')).toBeUndefined();
    expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe('');
    await expect(bridge.ai.listConversations({ agent: OrbitPartName.Browser })).resolves.toHaveLength(2);
    expect(queryByTestId(fixture, 'panel-private')).toBeUndefined();
  });

  it('keeps a question to send in the box when the agent cannot answer yet', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    configure(bridge);
    await bridge.ai.updateAgent({
      part: OrbitPartName.Browser,
      enabled: false,
      connectionId: undefined,
      model: undefined,
      backgroundModel: undefined,
    });
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Mail);
    const question: string = 'Translate this page into British English.';

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: question, send: true });
    await settle(fixture);

    expect(queryByTestId(fixture, 'agent-off')).toBeDefined();
    expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe(question);
    expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Orbit docs');
    expect(queryByTestId(fixture, 'message-user')).toBeUndefined();
  });

  describe('in a private window', (): void => {
    function configurePrivate(bridge: PreviewOrbitBridge): void {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          { provide: OrbitBridge, useValue: bridge },
          { provide: PrivateWindow, useClass: PrivateTestWindow },
        ],
      });
    }

    it('is marked private, and asks before the first question goes to the AI service', async (): Promise<void> => {
      const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
      configurePrivate(bridge);
      const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Mail);
      const question: string = 'Translate this page into British English.';
      expect(queryByTestId(fixture, 'panel-private')?.textContent).toContain('Private');

      TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: question, send: true });
      await settle(fixture);

      expect(queryByTestId(fixture, 'private-note')?.textContent).toContain('isn’t saved');
      expect(queryByTestId(fixture, 'message-user')).toBeUndefined();
      expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe(question);

      queryByTestId(fixture, 'private-note-send')?.click();
      await settle(fixture);

      expect(queryByTestId(fixture, 'private-note')).toBeUndefined();
      expect(queryByTestId(fixture, 'message-user')?.textContent).toBe(question);
      expect(queryByTestId(fixture, 'message-attachment')?.textContent).toContain('Orbit docs');
      await expect(bridge.ai.listConversations({ agent: undefined })).resolves.toEqual([]);

      // Agreed once, later questions in the window go without asking.
      TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: question, send: true });
      await settle(fixture);
      expect(queryByTestId(fixture, 'private-note')).toBeUndefined();
      expect(queryByTestId(fixture, 'message-user')?.textContent).toBe(question);
    });

    it('keeps the question and the page, unsent, when the user would rather not', async (): Promise<void> => {
      configurePrivate(new PreviewOrbitBridge());
      const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Browser);

      TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Browser, page, { text: 'Translate it', send: true });
      await settle(fixture);
      queryByTestId(fixture, 'private-note-cancel')?.click();
      await settle(fixture);

      expect(queryByTestId(fixture, 'private-note')).toBeUndefined();
      expect(queryByTestId(fixture, 'message-user')).toBeUndefined();
      expect(queryByTestId(fixture, 'composer')?.querySelector('textarea')?.value).toBe('Translate it');
      expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Orbit docs');
    });

    it('forgets its conversations when it closes', async (): Promise<void> => {
      const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
      configurePrivate(bridge);
      TestBed.inject(PrivateSharingConsent).give();
      const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Browser);
      type(fixture, 'Hello');
      queryByTestId(fixture, 'send')?.click();
      await settle(fixture);
      const remove: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.ai, 'deleteConversation');

      fixture.destroy();

      expect(remove).toHaveBeenCalledTimes(1);
    });
  });

  it('widens with the arrow keys on its edge, within its limits, and reports the width', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Mail);
    const widths: Array<number> = [];
    fixture.componentInstance.widthChange.subscribe((width: number): void => {
      widths.push(width);
    });
    const edge: HTMLElement | undefined = queryByTestId(fixture, 'assistant-panel-edge');

    edge?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    edge?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    edge?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await settle(fixture);

    expect(widths).toEqual([
      AssistantPanelWidths.Default + 16,
      AssistantPanelWidths.Narrowest,
      AssistantPanelWidths.Narrowest,
    ]);
    expect(edge?.getAttribute('aria-valuenow')).toBe(String(AssistantPanelWidths.Narrowest));
  });

  it('asks to close', async (): Promise<void> => {
    configure(new PreviewOrbitBridge());
    const fixture: ComponentFixture<AssistantPanel> = await create(OrbitPartName.Mail);
    let closes: number = 0;
    fixture.componentInstance.closed.subscribe((): void => {
      closes++;
    });

    queryByTestId(fixture, 'assistant-panel-close')?.click();

    expect(closes).toBe(1);
  });
});
