import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../testing/query-by-test-id';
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
});
