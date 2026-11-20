import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { EmptyState } from './empty-state';

describe('EmptyState', (): void => {
  let fixture: ComponentFixture<EmptyState>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('heading', 'All caught up');
    await fixture.whenStable();
  });

  it('shows its heading', (): void => {
    expect(hostElement(fixture).querySelector('.empty__heading')?.textContent).toBe('All caught up');
    expect(hostElement(fixture).querySelector('.empty__text')).toBeNull();
  });

  it('shows its icon and text when it has them', async (): Promise<void> => {
    fixture.componentRef.setInput('icon', 'inbox');
    fixture.componentRef.setInput('text', 'No new mail.');
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('.ti-inbox')).not.toBeNull();
    expect(hostElement(fixture).querySelector('.empty__text')?.textContent).toBe('No new mail.');
  });
});
