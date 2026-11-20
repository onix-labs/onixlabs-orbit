import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Button } from './button';
import { ButtonSize } from './button-size';
import { ButtonVariant } from './button-variant';

describe('Button', (): void => {
  let fixture: ComponentFixture<Button>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Button);
    await fixture.whenStable();
  });

  it('is a secondary, medium button by default', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.dataset['variant']).toBe(ButtonVariant.Secondary);
    expect(element.dataset['size']).toBe(ButtonSize.Medium);
  });

  it('shows the variant it is given', async (): Promise<void> => {
    fixture.componentRef.setInput('variant', ButtonVariant.Primary);
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.dataset['variant']).toBe(ButtonVariant.Primary);
  });
});
