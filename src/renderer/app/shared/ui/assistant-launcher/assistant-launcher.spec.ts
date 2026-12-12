import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../testing/query-by-test-id';
import { AssistantPanelRequests } from '../../parts/assistant-panel-requests';
import { AssistantLauncher } from './assistant-launcher';

describe('AssistantLauncher', (): void => {
  it('asks for the part’s agent beside the part', async (): Promise<void> => {
    const fixture: ComponentFixture<AssistantLauncher> = TestBed.createComponent(AssistantLauncher);
    fixture.componentRef.setInput('part', OrbitPartName.Calendar);
    await fixture.whenStable();
    const button: HTMLElement | undefined = queryByTestId(fixture, 'ask-calendar');

    button?.click();

    expect(button?.getAttribute('aria-label')).toBe('Ask the Calendar agent');
    expect(button?.textContent).toContain('Ask');
    const requests: AssistantPanelRequests = TestBed.inject(AssistantPanelRequests);
    expect(requests.asks()).toBe(1);
    expect(requests.take()).toEqual({ part: OrbitPartName.Calendar, item: undefined });
  });

  it('hands what the user has open to the assistant', async (): Promise<void> => {
    const fixture: ComponentFixture<AssistantLauncher> = TestBed.createComponent(AssistantLauncher);
    const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Lunch?' };
    fixture.componentRef.setInput('part', OrbitPartName.Mail);
    fixture.componentRef.setInput('attach', email);
    await fixture.whenStable();
    const button: HTMLElement | undefined = queryByTestId(fixture, 'ask-mail');

    button?.click();

    expect(button?.getAttribute('aria-label')).toBe('Ask the Mail agent about “Lunch?”');
    expect(TestBed.inject(AssistantPanelRequests).take()).toEqual({ part: OrbitPartName.Mail, item: email });
  });
});
