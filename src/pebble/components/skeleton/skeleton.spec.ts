import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Skeleton } from './skeleton';
import { SkeletonShape } from './skeleton-shape';

describe('Skeleton', (): void => {
  let fixture: ComponentFixture<Skeleton>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Skeleton);
    await fixture.whenStable();
  });

  it('is hidden from screen readers', (): void => {
    expect(hostElement(fixture).getAttribute('aria-hidden')).toBe('true');
  });

  it('takes the shape and size it is given', async (): Promise<void> => {
    fixture.componentRef.setInput('shape', SkeletonShape.Circle);
    fixture.componentRef.setInput('width', '2rem');
    await fixture.whenStable();
    expect(hostElement(fixture).dataset['shape']).toBe(SkeletonShape.Circle);
    expect(hostElement(fixture).style.width).toBe('2rem');
  });
});
