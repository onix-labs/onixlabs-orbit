import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../testing/query-by-test-id';
import { AssistantHandoff } from '../../parts/assistant-handoff';
import { AssistantLauncher } from './assistant-launcher';

describe('AssistantLauncher', (): void => {
  it('opens the assistant on the part’s agent', async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture: ComponentFixture<AssistantLauncher> = TestBed.createComponent(AssistantLauncher);
    fixture.componentRef.setInput('part', OrbitPartName.Calendar);
    await fixture.whenStable();
    const link: HTMLElement | undefined = queryByTestId(fixture, 'ask-calendar');
    expect(link?.getAttribute('href')).toBe('/assistant?agent=calendar');
    expect(link?.getAttribute('aria-label')).toBe('Ask the Calendar agent');
    expect(link?.textContent).toContain('Ask');
  });

  it('hands what the user has open to the assistant', async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'assistant', children: [] }])] });
    const fixture: ComponentFixture<AssistantLauncher> = TestBed.createComponent(AssistantLauncher);
    const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Lunch?' };
    fixture.componentRef.setInput('part', OrbitPartName.Mail);
    fixture.componentRef.setInput('attach', email);
    await fixture.whenStable();
    const link: HTMLElement | undefined = queryByTestId(fixture, 'ask-mail');

    link?.click();
    await fixture.whenStable();

    expect(link?.getAttribute('aria-label')).toBe('Ask the Mail agent about “Lunch?”');
    expect(TestBed.inject(AssistantHandoff).take()).toEqual(email);
  });
});
