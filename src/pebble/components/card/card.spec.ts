import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Card } from './card';

describe('Card', (): void => {
  it('renders', async (): Promise<void> => {
    const fixture: ComponentFixture<Card> = TestBed.createComponent(Card);
    await fixture.whenStable();
    expect(fixture.componentInstance).toBeInstanceOf(Card);
  });
});
