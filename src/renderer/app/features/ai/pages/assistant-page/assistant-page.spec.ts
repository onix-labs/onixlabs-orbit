import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AiConnection } from '@shared/ai/ai-connection';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SetupOffer } from '../../services/setup-offer';
import { AssistantPage } from './assistant-page';

async function settle(fixture: ComponentFixture<AssistantPage>): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
  await fixture.whenStable();
}

async function create(bridge: PreviewOrbitBridge, agent: string | undefined): Promise<ComponentFixture<AssistantPage>> {
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
  const fixture: ComponentFixture<AssistantPage> = TestBed.createComponent(AssistantPage);
  fixture.componentRef.setInput('agent', agent);
  await settle(fixture);
  return fixture;
}

function type(fixture: ComponentFixture<AssistantPage>, text: string): void {
  const textarea: HTMLTextAreaElement | null | undefined = queryByTestId(fixture, 'composer')?.querySelector(
    'textarea',
  );
  if (textarea === null || textarea === undefined) {
    throw new Error('No message box.');
  }
  textarea.value = text;
  textarea.dispatchEvent(new Event('input'));
}

describe('AssistantPage', (): void => {
  it('opens the agent named in the address, and chats with it', async (): Promise<void> => {
    const fixture: ComponentFixture<AssistantPage> = await create(new PreviewOrbitBridge(), 'mail');
    expect(hostElement(fixture).textContent).toContain('Email agent');
    type(fixture, 'What is new?');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);
    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe('What is new?');
    expect(queryByTestId(fixture, 'message-assistant')?.textContent).toContain('You asked the Email agent');
  });

  it('opens the agent and conversation last shown when it comes back from the side strip', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const first: ComponentFixture<AssistantPage> = await create(bridge, 'mail');
    type(first, 'Anything urgent?');
    queryByTestId(first, 'send')?.click();
    await settle(first);
    first.destroy();
    const second: ComponentFixture<AssistantPage> = TestBed.createComponent(AssistantPage);
    await settle(second);
    expect(hostElement(second).textContent).toContain('Email agent');
    expect(queryByTestId(second, 'message-user')?.textContent).toBe('Anything urgent?');
  });

  it('shows a tool call and its approval in line, and runs on once approved', async (): Promise<void> => {
    const fixture: ComponentFixture<AssistantPage> = await create(new PreviewOrbitBridge(), 'todos');
    type(fixture, 'Remind me to water the plants');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);
    expect(queryByTestId(fixture, 'tool-todos.create-todo')).toBeDefined();
    expect(queryByTestId(fixture, 'stop')).toBeDefined();
    queryByTestId(fixture, 'approve-once')?.click();
    await settle(fixture);
    expect(hostElement(fixture).textContent).toContain('Added it to your to-dos.');
    expect(queryByTestId(fixture, 'send')).toBeDefined();
  });

  it('copies an answer', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const fixture: ComponentFixture<AssistantPage> = await create(bridge, 'mail');
    type(fixture, 'Hello');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    queryByTestId(fixture, 'copy-answer')?.click();
    await settle(fixture);

    expect(bridge.copiedTexts).toEqual([queryByTestId(fixture, 'message-assistant')?.textContent.trim()]);
  });

  it('asks a reworded question in a new conversation, keeping the first', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const fixture: ComponentFixture<AssistantPage> = await create(bridge, 'mail');
    type(fixture, 'What is new?');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    queryByTestId(fixture, 'edit-question')?.click();
    await settle(fixture);
    const editor: HTMLTextAreaElement | null | undefined = queryByTestId(fixture, 'edit-question-text')?.querySelector(
      'textarea',
    );
    if (editor === null || editor === undefined) {
      throw new Error('No question box.');
    }
    editor.value = 'What is urgent?';
    editor.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'save-question')?.click();
    await settle(fixture);

    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe('What is urgent?');
    expect(queryByTestId(fixture, 'message-assistant')?.textContent).toContain('What is urgent?');
    await expect(bridge.ai.listConversations({ agent: OrbitPartName.Mail })).resolves.toHaveLength(2);
  });

  it('says so when the agent is switched off', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    await bridge.ai.updateAgent({
      part: OrbitPartName.Notes,
      enabled: false,
      connectionId: undefined,
      model: undefined,
      backgroundModel: undefined,
    });
    const fixture: ComponentFixture<AssistantPage> = await create(bridge, 'notes');
    expect(queryByTestId(fixture, 'agent-off')?.textContent).toContain('Switch the Notes agent on');
    expect(queryByTestId(fixture, 'send')?.hasAttribute('disabled')).toBe(true);
  });

  it('says plainly when no AI connection is set up, and where to set one up', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const [connection]: ReadonlyArray<AiConnection> = await bridge.ai.listConnections();
    if (connection === undefined) {
      throw new Error('No preview connection.');
    }
    await bridge.ai.removeConnection({ id: connection.id });
    await bridge.ai.updateAgent({
      part: OrbitPartName.Browser,
      enabled: true,
      connectionId: undefined,
      model: undefined,
      backgroundModel: undefined,
    });

    const fixture: ComponentFixture<AssistantPage> = await create(bridge, 'browser');
    expect(queryByTestId(fixture, 'setup-guide')).not.toBeNull();
    TestBed.inject(SetupOffer).close();
    await settle(fixture);

    expect(queryByTestId(fixture, 'agent-off')?.textContent).toContain('No AI connection is set up');
    expect(queryByTestId(fixture, 'open-setup')).not.toBeNull();
    expect(queryByTestId(fixture, 'set-up-connection')?.getAttribute('href')).toBe('/assistant/connections');
    expect(queryByTestId(fixture, 'send')?.hasAttribute('disabled')).toBe(true);
  });
});
