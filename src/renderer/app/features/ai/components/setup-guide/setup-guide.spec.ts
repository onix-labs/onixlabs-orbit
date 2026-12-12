import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { FirstQuestion } from './first-question';
import { SetupGuide } from './setup-guide';

function field(fixture: ComponentFixture<SetupGuide>, testId: string, selector: string): HTMLInputElement {
  const element: Element | null | undefined = queryByTestId(fixture, testId)?.querySelector(selector);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`No ${testId}.`);
  }
  return element;
}

function type(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event('input'));
}

async function click(fixture: ComponentFixture<SetupGuide>, testId: string): Promise<void> {
  queryByTestId(fixture, testId)?.click();
  await fixture.whenStable();
  await fixture.whenStable();
}

describe('SetupGuide', (): void => {
  it('goes from a service and a key to switched-on agents and a first question', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<SetupGuide> = TestBed.createComponent(SetupGuide);
    const asked: Array<FirstQuestion> = [];
    fixture.componentInstance.asked.subscribe((question: FirstQuestion): void => {
      asked.push(question);
    });
    await fixture.whenStable();

    await click(fixture, 'setup-next');
    await click(fixture, 'setup-test');
    expect(queryByTestId(fixture, 'setup-error')?.textContent).toContain('Paste the key');

    type(field(fixture, 'setup-key', 'input'), 'sk-ant-test');
    await click(fixture, 'setup-test');
    expect(queryByTestId(fixture, 'setup-result')?.textContent).toContain('works');
    const connections: ReadonlyArray<AiConnection> = await bridge.ai.listConnections();
    expect(connections.at(-1)).toMatchObject({ label: 'Claude (Anthropic)', hasKey: true });

    await click(fixture, 'setup-next');
    const browser: HTMLInputElement = field(fixture, `setup-agent-${OrbitPartName.Browser}`, 'input');
    browser.click();
    await fixture.whenStable();
    await click(fixture, 'setup-enable');
    const agents: ReadonlyArray<AgentSummary> = await bridge.ai.listAgents();
    expect(agents.find((agent: AgentSummary): boolean => agent.part === OrbitPartName.Mail)?.connectionId).toBe(
      connections.at(-1)?.id,
    );
    expect(agents.find((agent: AgentSummary): boolean => agent.part === OrbitPartName.Browser)?.connectionId).not.toBe(
      connections.at(-1)?.id,
    );

    const question: HTMLTextAreaElement | null | undefined = queryByTestId(fixture, 'setup-question')?.querySelector(
      'textarea',
    );
    if (question === null || question === undefined) {
      throw new Error('No question.');
    }
    type(question, 'What can you do?');
    await click(fixture, 'setup-ask');

    expect(asked).toHaveLength(1);
    expect(asked[0]?.text).toBe('What can you do?');
    expect(asked[0]?.agent).not.toBe(OrbitPartName.Browser);
  });

  it('needs no key for Ollama on this computer', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<SetupGuide> = TestBed.createComponent(SetupGuide);
    await fixture.whenStable();
    const service: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'setup-service')?.querySelector(
      'select',
    );
    if (service === null || service === undefined) {
      throw new Error('No service menu.');
    }

    service.value = 'ollama';
    service.dispatchEvent(new Event('change'));
    await click(fixture, 'setup-next');

    expect(queryByTestId(fixture, 'setup-key')).toBeUndefined();
    await click(fixture, 'setup-test');
    expect(queryByTestId(fixture, 'setup-result')?.textContent).toContain('works');
  });
});
