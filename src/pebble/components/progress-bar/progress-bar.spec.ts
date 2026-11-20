import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { ProgressBar } from './progress-bar';

describe('ProgressBar', (): void => {
  let fixture: ComponentFixture<ProgressBar>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('label', 'Downloading');
    await fixture.whenStable();
  });

  it('is an indeterminate progress bar without a value', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.getAttribute('role')).toBe('progressbar');
    expect(element.getAttribute('aria-label')).toBe('Downloading');
    expect(element.hasAttribute('aria-valuenow')).toBe(false);
    expect(element.hasAttribute('data-indeterminate')).toBe(true);
  });

  it('fills to its value, kept within range', async (): Promise<void> => {
    fixture.componentRef.setInput('value', 25);
    await fixture.whenStable();
    const fill: HTMLElement | null = hostElement(fixture).querySelector('.progress__fill');
    expect(hostElement(fixture).getAttribute('aria-valuenow')).toBe('25');
    expect(fill?.style.width).toBe('25%');
    fixture.componentRef.setInput('value', 140);
    await fixture.whenStable();
    expect(hostElement(fixture).getAttribute('aria-valuenow')).toBe('100');
  });
});
