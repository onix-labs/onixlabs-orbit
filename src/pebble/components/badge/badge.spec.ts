import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Intent } from '../../core/intent';
import { Badge } from './badge';

describe('Badge', (): void => {
  let fixture: ComponentFixture<Badge>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Badge);
    await fixture.whenStable();
  });

  it('is neutral by default', (): void => {
    expect(hostElement(fixture).dataset['intent']).toBe(Intent.Neutral);
  });

  it('shows the intent it is given, as a pill if asked', async (): Promise<void> => {
    fixture.componentRef.setInput('intent', Intent.Danger);
    fixture.componentRef.setInput('pill', true);
    await fixture.whenStable();
    expect(hostElement(fixture).dataset['intent']).toBe(Intent.Danger);
    expect(hostElement(fixture).hasAttribute('data-pill')).toBe(true);
  });
});
