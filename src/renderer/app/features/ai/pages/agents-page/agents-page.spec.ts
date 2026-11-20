import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AgentsPage } from './agents-page';

describe('AgentsPage', (): void => {
  it('switches an agent off', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<AgentsPage> = TestBed.createComponent(AgentsPage);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'agent-mail')?.textContent).toContain('Email agent');
    queryByTestId(fixture, 'enable-mail')?.querySelector('input')?.click();
    await fixture.whenStable();
    const agents: ReadonlyArray<AgentSummary> = await bridge.ai.listAgents();
    expect(agents.find((agent: AgentSummary): boolean => agent.part === OrbitPartName.Mail)?.enabled).toBe(false);
  });
});
